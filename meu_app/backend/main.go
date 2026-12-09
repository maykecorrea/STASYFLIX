package main

import (
	"log"
	"os"
	"path/filepath"
	"safevault-backend/controllers"
	"safevault-backend/database"
	"strings"

	"github.com/gin-gonic/gin"
)

func SetupRouter() *gin.Engine {
	r := gin.Default()

	allowedOriginsEnv := os.Getenv("ALLOWED_ORIGINS")
	if allowedOriginsEnv == "" {
		allowedOriginsEnv = "http://localhost:5173,http://localhost:3000,http://localhost:4173"
	}
	allowedSet := make(map[string]bool)
	for _, o := range strings.Split(allowedOriginsEnv, ",") {
		trimmed := strings.TrimSpace(o)
		if trimmed != "" {
			allowedSet[trimmed] = true
		}
	}

	// CORS + Headers de Segurança
	r.Use(func(c *gin.Context) {
		origin := c.GetHeader("Origin")
		if allowedSet["*"] || (origin != "" && allowedSet[origin]) {
			c.Writer.Header().Set("Access-Control-Allow-Origin", origin)
			c.Writer.Header().Set("Vary", "Origin")
		}
		c.Writer.Header().Set("Access-Control-Allow-Methods", "POST, GET, PUT, DELETE, OPTIONS")
		c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Device-ID, X-User-ID, X-Admin-Key")
		c.Writer.Header().Set("X-Content-Type-Options", "nosniff")
		c.Writer.Header().Set("X-Frame-Options", "DENY")
		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(204)
			return
		}
		c.Next()
	})

	// Rota Protegida de Storage com sanitização contra Path Traversal
	r.GET("/storage/:owner_id/:filename", func(c *gin.Context) {
		ownerID := controllers.SanitizeSegment(c.Param("owner_id"), "")
		filename := controllers.SanitizeSegment(c.Param("filename"), "")
		reqDeviceID := controllers.SanitizeSegment(c.GetHeader("X-Device-ID"), "")
		reqUserID := controllers.SanitizeSegment(c.GetHeader("X-User-ID"), "")

		if ownerID == "" || filename == "" || (reqDeviceID != ownerID && reqUserID != ownerID) {
			c.AbortWithStatusJSON(403, gin.H{"error": "Acesso Negado. Credenciais inválidas para este arquivo."})
			return
		}

		diskPath := filepath.Join(controllers.GetStorageDir(), ownerID, filename)
		c.File(diskPath)
	})

	api := r.Group("/api")
	{
		api.GET("/status", func(c *gin.Context) {
			c.JSON(200, gin.H{"status": "ok", "message": "StashFlix API Online"})
		})

		// Auth & Subscriptions
		api.POST("/auth/register", controllers.RegisterDevice)
		api.POST("/subscriptions/trial", controllers.StartTrial)
		api.POST("/subscriptions/upgrade", controllers.UpgradeToPro)

		// Cloud Sync & Multi-Device / Desktop ZIP Backup
		api.POST("/backup/upload", controllers.UploadFile)
		api.GET("/backup/list/:device_id", controllers.ListFiles)
		api.GET("/backup/user/:user_id", controllers.ListUserFiles)
		api.GET("/backup/download/:file_id", controllers.DownloadFile)
		api.GET("/backup/export-zip/:user_id", controllers.ExportUserBackupZip)

		// Direct Upload com assinatura HMAC real
		api.GET("/storage/presigned-url", controllers.GeneratePresignedURL)
		api.PUT("/storage/s3-put-mock", controllers.S3PutMock)

		// Webhooks Financeiros (RevenueCat)
		api.POST("/webhooks/revenuecat", controllers.HandleRevenueCatWebhook)

		// Links de Autodestruição
		api.POST("/links/generate", controllers.GenerateSecureLink)
		api.GET("/links/view/:token", controllers.ViewSecureLink)

		// Admin Dashboard
		api.GET("/admin/stats", controllers.GetAdminStats)
	}

	return r
}

func main() {
	log.Println("Iniciando StashFlix Backend...")
	database.Connect()

	r := SetupRouter()

	port := strings.TrimSpace(os.Getenv("PORT"))
	if port == "" {
		port = "8080"
	}

	log.Printf("Servidor rodando na porta %s...", port)
	if err := r.Run(":" + port); err != nil {
		log.Fatalf("Erro ao iniciar o servidor: %v", err)
	}
}
