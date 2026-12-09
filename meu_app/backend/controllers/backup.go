package controllers

import (
	"archive/zip"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"safevault-backend/database"
	"safevault-backend/models"
	"time"

	"github.com/gin-gonic/gin"
)

// UploadFile handles receiving a backup file from the mobile app.
func UploadFile(c *gin.Context) {
	deviceID := SanitizeSegment(c.PostForm("device_id"), "")
	userID := SanitizeSegment(c.PostForm("user_id"), SanitizeSegment(c.GetHeader("X-User-ID"), ""))
	album := SanitizeSegment(c.PostForm("album"), "Main")
	originalName := SanitizeSegment(c.PostForm("original_name"), "")

	if deviceID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "DeviceID é obrigatório"})
		return
	}

	var user models.User
	if err := database.DB.Where("device_id = ?", deviceID).First(&user).Error; err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não autorizado"})
		return
	}

	if user.Plan == models.PlanFree {
		c.JSON(http.StatusForbidden, gin.H{"error": "Backup em nuvem requer Plano PRO ou Trial"})
		return
	}

	if userID == "" {
		userID = user.UserID
	}

	file, err := c.FormFile("file")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Arquivo não enviado"})
		return
	}

	ownerDir := userID
	if ownerDir == "" {
		ownerDir = deviceID
	}

	storagePath := filepath.Join(GetStorageDir(), ownerDir)
	if err := os.MkdirAll(storagePath, 0o750); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao criar diretório de storage"})
		return
	}

	filename := SanitizeSegment(file.Filename, fmt.Sprintf("file_%d", time.Now().UnixNano()))
	if originalName == "" {
		originalName = filename
	}
	diskPath := filepath.Join(storagePath, filename)

	if err := c.SaveUploadedFile(file, diskPath); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Falha ao salvar o arquivo"})
		return
	}

	cloudFile := models.CloudFile{
		UserID:       userID,
		DeviceID:     deviceID,
		Album:        album,
		FileName:     filename,
		OriginalName: originalName,
		MimeType:     file.Header.Get("Content-Type"),
		FileSize:     file.Size,
		FileURL:      fmt.Sprintf("/storage/%s/%s", ownerDir, filename),
		StoragePath:  diskPath,
	}
	database.DB.Create(&cloudFile)

	c.JSON(http.StatusOK, gin.H{
		"message": "Upload concluído com sucesso!",
		"file":    cloudFile,
	})
}

// ListFiles returns all uploaded files for a specific device.
func ListFiles(c *gin.Context) {
	deviceID := SanitizeSegment(c.Param("device_id"), "")
	reqDeviceID := SanitizeSegment(c.GetHeader("X-Device-ID"), "")

	if deviceID == "" || (reqDeviceID != "" && reqDeviceID != deviceID) {
		c.JSON(http.StatusForbidden, gin.H{"error": "Acesso não autorizado aos arquivos deste dispositivo"})
		return
	}

	var user models.User
	if err := database.DB.Where("device_id = ?", deviceID).First(&user).Error; err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não autorizado"})
		return
	}

	var files []models.CloudFile
	database.DB.Where("device_id = ?", deviceID).Order("created_at desc").Find(&files)

	c.JSON(http.StatusOK, gin.H{"files": files})
}

// ListUserFiles returns all cloud backup files for a user account across all devices.
func ListUserFiles(c *gin.Context) {
	userID := SanitizeSegment(c.Param("user_id"), "")
	reqUserID := SanitizeSegment(c.GetHeader("X-User-ID"), "")

	if userID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "user_id inválido"})
		return
	}
	if reqUserID != userID {
		c.JSON(http.StatusForbidden, gin.H{"error": "Header X-User-ID obrigatório e deve corresponder à conta"})
		return
	}

	var files []models.CloudFile
	database.DB.Where("user_id = ?", userID).Order("created_at desc").Find(&files)

	c.JSON(http.StatusOK, gin.H{
		"user_id": userID,
		"total":   len(files),
		"files":   files,
	})
}

// DownloadFile streams an individual cloud backup file after ownership check.
func DownloadFile(c *gin.Context) {
	fileID := c.Param("file_id")
	reqUserID := SanitizeSegment(c.GetHeader("X-User-ID"), "")
	reqDeviceID := SanitizeSegment(c.GetHeader("X-Device-ID"), "")

	var cloudFile models.CloudFile
	if err := database.DB.First(&cloudFile, fileID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Arquivo não encontrado"})
		return
	}

	authorized := (cloudFile.UserID != "" && reqUserID == cloudFile.UserID) ||
		(reqDeviceID != "" && reqDeviceID == cloudFile.DeviceID)
	if !authorized {
		c.JSON(http.StatusForbidden, gin.H{"error": "Acesso negado a este arquivo"})
		return
	}

	diskPath := cloudFile.StoragePath
	if diskPath == "" {
		ownerDir := cloudFile.UserID
		if ownerDir == "" {
			ownerDir = cloudFile.DeviceID
		}
		diskPath = filepath.Join(GetStorageDir(), SanitizeSegment(ownerDir, ""), SanitizeSegment(cloudFile.FileName, ""))
	}

	if _, err := os.Stat(diskPath); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Conteúdo do arquivo não encontrado no disco"})
		return
	}

	downloadName := cloudFile.OriginalName
	if downloadName == "" {
		downloadName = cloudFile.FileName
	}
	c.Header("Content-Disposition", fmt.Sprintf("attachment; filename=%q", downloadName))
	c.File(diskPath)
}

// ExportUserBackupZip streams a complete ZIP archive of all cloud backup files for Desktop download.
func ExportUserBackupZip(c *gin.Context) {
	userID := SanitizeSegment(c.Param("user_id"), "")
	reqUserID := SanitizeSegment(c.GetHeader("X-User-ID"), "")

	if userID == "" || reqUserID != userID {
		c.JSON(http.StatusForbidden, gin.H{"error": "Acesso negado. Envie o header X-User-ID da conta."})
		return
	}

	var files []models.CloudFile
	database.DB.Where("user_id = ?", userID).Order("album asc, created_at asc").Find(&files)

	if len(files) == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Nenhum arquivo de backup encontrado para esta conta"})
		return
	}

	zipName := fmt.Sprintf("StashFlix_Backup_%s.zip", time.Now().Format("2006-01-02"))
	c.Header("Content-Type", "application/zip")
	c.Header("Content-Disposition", fmt.Sprintf("attachment; filename=%q", zipName))

	zw := zip.NewWriter(c.Writer)
	defer zw.Close()

	usedNames := make(map[string]int)

	for _, f := range files {
		diskPath := f.StoragePath
		if diskPath == "" {
			ownerDir := f.UserID
			if ownerDir == "" {
				ownerDir = f.DeviceID
			}
			diskPath = filepath.Join(GetStorageDir(), SanitizeSegment(ownerDir, ""), SanitizeSegment(f.FileName, ""))
		}

		src, err := os.Open(diskPath)
		if err != nil {
			continue
		}

		albumDir := SanitizeSegment(f.Album, "Main")
		entryFile := SanitizeSegment(f.OriginalName, SanitizeSegment(f.FileName, "arquivo"))
		entryPath := fmt.Sprintf("%s/%s", albumDir, entryFile)
		if count, exists := usedNames[entryPath]; exists {
			usedNames[entryPath] = count + 1
			ext := filepath.Ext(entryFile)
			base := entryFile[:len(entryFile)-len(ext)]
			entryPath = fmt.Sprintf("%s/%s_%d%s", albumDir, base, count+1, ext)
		} else {
			usedNames[entryPath] = 1
		}

		writer, err := zw.Create(entryPath)
		if err == nil {
			_, _ = io.Copy(writer, src)
		}
		_ = src.Close()
	}
}
