package controllers

import (
	"crypto/subtle"
	"net/http"
	"os"
	"safevault-backend/database"
	"safevault-backend/models"
	"strings"

	"github.com/gin-gonic/gin"
)

func GetAdminStats(c *gin.Context) {
	adminKey := strings.TrimSpace(os.Getenv("ADMIN_API_KEY"))
	if adminKey != "" {
		provided := strings.TrimSpace(c.GetHeader("X-Admin-Key"))
		if subtle.ConstantTimeCompare([]byte(provided), []byte(adminKey)) != 1 {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Chave administrativa inválida"})
			return
		}
	}

	var totalUsers int64
	var proUsers int64
	var totalFiles int64

	database.DB.Model(&models.User{}).Count(&totalUsers)
	database.DB.Model(&models.User{}).Where("plan = ?", models.PlanPro).Count(&proUsers)
	database.DB.Model(&models.CloudFile{}).Count(&totalFiles)

	type Result struct {
		TotalSize int64
	}
	var res Result
	database.DB.Model(&models.CloudFile{}).Select("coalesce(sum(file_size), 0) as total_size").Scan(&res)

	storageMB := float64(res.TotalSize) / 1024 / 1024

	c.JSON(http.StatusOK, gin.H{
		"total_users":     totalUsers,
		"pro_users":       proUsers,
		"total_files":     totalFiles,
		"storage_used_mb": storageMB,
		"server_status":   "Online",
	})
}
