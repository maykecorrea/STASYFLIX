package controllers

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"safevault-backend/database"
	"safevault-backend/models"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
)

func computeStorageSignature(ownerID, filename string, expiration int64) string {
	dataToSign := fmt.Sprintf("%s:%s:%d", ownerID, filename, expiration)
	h := hmac.New(sha256.New, []byte(GetSigningSecret()))
	h.Write([]byte(dataToSign))
	return hex.EncodeToString(h.Sum(nil))
}

// GeneratePresignedURL generates a time-limited HMAC-signed upload URL.
func GeneratePresignedURL(c *gin.Context) {
	deviceID := SanitizeSegment(c.Query("device_id"), "")
	userID := SanitizeSegment(c.Query("user_id"), SanitizeSegment(c.GetHeader("X-User-ID"), ""))
	filename := SanitizeSegment(c.Query("filename"), "")
	album := SanitizeSegment(c.Query("album"), "Main")
	originalName := SanitizeSegment(c.Query("original_name"), filename)

	if deviceID == "" || filename == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Parâmetros device_id e filename são obrigatórios"})
		return
	}

	var user models.User
	if err := database.DB.Where("device_id = ?", deviceID).First(&user).Error; err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não encontrado"})
		return
	}

	if user.Plan == models.PlanFree {
		c.JSON(http.StatusForbidden, gin.H{"error": "Upload direto para nuvem requer Plano PRO ou Trial"})
		return
	}

	if userID == "" {
		userID = user.UserID
	}
	ownerDir := userID
	if ownerDir == "" {
		ownerDir = deviceID
	}

	expiration := time.Now().Add(5 * time.Minute).Unix()
	signature := computeStorageSignature(ownerDir, filename, expiration)

	params := url.Values{}
	params.Set("device_id", deviceID)
	params.Set("user_id", userID)
	params.Set("filename", filename)
	params.Set("album", album)
	params.Set("original_name", originalName)
	params.Set("expires", strconv.FormatInt(expiration, 10))
	params.Set("signature", signature)

	uploadURL := fmt.Sprintf("%s/api/storage/s3-put-mock?%s", GetPublicBaseURL(), params.Encode())

	c.JSON(http.StatusOK, gin.H{
		"presigned_url": uploadURL,
		"expires_in":    300,
		"bucket_path":   fmt.Sprintf("%s/%s", ownerDir, filename),
	})
}

// S3PutMock verifies the HMAC signature & expiration and persists the uploaded bytes to disk.
func S3PutMock(c *gin.Context) {
	deviceID := SanitizeSegment(c.Query("device_id"), "")
	userID := SanitizeSegment(c.Query("user_id"), "")
	filename := SanitizeSegment(c.Query("filename"), "")
	album := SanitizeSegment(c.Query("album"), "Main")
	originalName := SanitizeSegment(c.Query("original_name"), filename)
	expiresStr := c.Query("expires")
	signature := c.Query("signature")

	if filename == "" || signature == "" || expiresStr == "" {
		c.JSON(http.StatusForbidden, gin.H{"error": "Assinatura ou parâmetros de upload ausentes"})
		return
	}

	expiration, err := strconv.ParseInt(expiresStr, 10, 64)
	if err != nil || time.Now().Unix() > expiration {
		c.JSON(http.StatusForbidden, gin.H{"error": "URL pré-assinada expirada"})
		return
	}

	ownerDir := userID
	if ownerDir == "" {
		ownerDir = deviceID
	}
	if ownerDir == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Identificador de proprietário ausente"})
		return
	}

	expectedSig := computeStorageSignature(ownerDir, filename, expiration)
	if !hmac.Equal([]byte(signature), []byte(expectedSig)) {
		c.JSON(http.StatusForbidden, gin.H{"error": "Assinatura HMAC inválida"})
		return
	}

	storageDir := filepath.Join(GetStorageDir(), ownerDir)
	if err := os.MkdirAll(storageDir, 0o750); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao preparar diretório de armazenamento"})
		return
	}

	diskPath := filepath.Join(storageDir, filename)
	outFile, err := os.Create(diskPath)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao gravar arquivo no storage"})
		return
	}
	written, copyErr := io.Copy(outFile, c.Request.Body)
	closeErr := outFile.Close()
	if copyErr != nil || closeErr != nil {
		_ = os.Remove(diskPath)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Falha ao concluir gravação do arquivo"})
		return
	}

	cloudFile := models.CloudFile{
		UserID:       userID,
		DeviceID:     deviceID,
		Album:        album,
		FileName:     filename,
		OriginalName: originalName,
		MimeType:     c.GetHeader("Content-Type"),
		FileSize:     written,
		FileURL:      fmt.Sprintf("/storage/%s/%s", ownerDir, filename),
		StoragePath:  diskPath,
	}
	database.DB.Create(&cloudFile)

	c.JSON(http.StatusOK, gin.H{
		"status": "Arquivo recebido e armazenado com sucesso",
		"file":   cloudFile,
	})
}
