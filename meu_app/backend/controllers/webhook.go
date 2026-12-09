package controllers

import (
	"crypto/subtle"
	"log"
	"net/http"
	"os"
	"safevault-backend/database"
	"safevault-backend/models"
	"strings"

	"github.com/gin-gonic/gin"
)

type RevenueCatWebhook struct {
	Event struct {
		Type        string `json:"type"`
		AppUserID   string `json:"app_user_id"`
		Entitlement string `json:"entitlement_id"`
	} `json:"event"`
}

// HandleRevenueCatWebhook validates webhook authorization secret and updates user subscription plan.
func HandleRevenueCatWebhook(c *gin.Context) {
	expectedSecret := strings.TrimSpace(os.Getenv("REVENUECAT_WEBHOOK_SECRET"))
	if expectedSecret != "" {
		authHeader := strings.TrimSpace(c.GetHeader("Authorization"))
		token := strings.TrimPrefix(authHeader, "Bearer ")
		if subtle.ConstantTimeCompare([]byte(token), []byte(expectedSecret)) != 1 {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Assinatura de webhook não autorizada"})
			return
		}
	}

	var payload RevenueCatWebhook
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Payload inválido"})
		return
	}

	appUserID := SanitizeSegment(payload.Event.AppUserID, "")
	eventType := payload.Event.Type

	log.Printf("Webhook Recebido: Tipo=%s, Usuario=%s", eventType, appUserID)

	var user models.User
	if err := database.DB.Where("device_id = ? OR user_id = ?", appUserID, appUserID).First(&user).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Usuário não encontrado no banco de dados"})
		return
	}

	switch eventType {
	case "INITIAL_PURCHASE", "RENEWAL", "UNCANCELLATION":
		user.Plan = models.PlanPro
	case "CANCELLATION", "EXPIRATION":
		user.Plan = models.PlanFree
	}

	database.DB.Save(&user)
	c.JSON(http.StatusOK, gin.H{"status": "Webhook processado com sucesso"})
}
