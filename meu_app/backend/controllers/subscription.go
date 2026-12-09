package controllers

import (
	"net/http"
	"os"
	"safevault-backend/database"
	"safevault-backend/models"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

type RegisterRequest struct {
	DeviceID string `json:"device_id" binding:"required"`
	UserID   string `json:"user_id"`
	Email    string `json:"email"`
}

// RegisterDevice registers or synchronizes a user/device record.
func RegisterDevice(c *gin.Context) {
	var req RegisterRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "DeviceID é obrigatório"})
		return
	}

	req.DeviceID = SanitizeSegment(req.DeviceID, "")
	if req.DeviceID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "DeviceID inválido"})
		return
	}
	req.UserID = SanitizeSegment(req.UserID, "")
	req.Email = strings.TrimSpace(strings.ToLower(req.Email))

	var user models.User
	result := database.DB.Where("device_id = ?", req.DeviceID).First(&user)

	if result.Error != nil {
		user = models.User{
			DeviceID: req.DeviceID,
			UserID:   req.UserID,
			Email:    req.Email,
			Plan:     models.PlanFree,
		}
		// Se outro dispositivo do mesmo UserID já for PRO/TRIAL, herda o plano da conta
		if req.UserID != "" {
			var existingAccount models.User
			if err := database.DB.Where("user_id = ? AND plan IN ?", req.UserID, []models.PlanType{models.PlanPro, models.PlanTrial}).First(&existingAccount).Error; err == nil {
				user.Plan = existingAccount.Plan
				user.TrialEndsAt = existingAccount.TrialEndsAt
			}
		}
		database.DB.Create(&user)
	} else {
		updated := false
		if req.UserID != "" && user.UserID != req.UserID {
			user.UserID = req.UserID
			updated = true
		}
		if req.Email != "" && user.Email != req.Email {
			user.Email = req.Email
			updated = true
		}
		if updated {
			database.DB.Save(&user)
		}
	}

	if user.Plan == models.PlanTrial && !user.IsTrialActive() {
		user.Plan = models.PlanFree
		database.DB.Save(&user)
	}

	c.JSON(http.StatusOK, gin.H{"user": user})
}

// StartTrial starts a 7-day free trial once per device/account.
func StartTrial(c *gin.Context) {
	var req RegisterRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "DeviceID é obrigatório"})
		return
	}

	var user models.User
	if err := database.DB.Where("device_id = ?", SanitizeSegment(req.DeviceID, "")).First(&user).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Usuário não encontrado"})
		return
	}

	if user.Plan == models.PlanPro {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Você já possui o plano PRO"})
		return
	}

	if !user.TrialEndsAt.IsZero() {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Você já utilizou o seu período de teste"})
		return
	}

	user.Plan = models.PlanTrial
	user.TrialEndsAt = time.Now().AddDate(0, 0, 7)
	database.DB.Save(&user)

	c.JSON(http.StatusOK, gin.H{"message": "Período de teste de 7 dias iniciado com sucesso!", "user": user})
}

// UpgradeToPro upgrades a user to PRO only when ALLOW_DEV_UPGRADE=true (in production, use RevenueCat Webhook).
func UpgradeToPro(c *gin.Context) {
	if strings.ToLower(os.Getenv("ALLOW_DEV_UPGRADE")) != "true" {
		c.JSON(http.StatusForbidden, gin.H{
			"error": "Upgrade direto desabilitado em produção. Utilize o fluxo oficial de assinatura via RevenueCat.",
		})
		return
	}

	var req RegisterRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "DeviceID é obrigatório"})
		return
	}

	var user models.User
	if err := database.DB.Where("device_id = ?", SanitizeSegment(req.DeviceID, "")).First(&user).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Usuário não encontrado"})
		return
	}

	user.Plan = models.PlanPro
	database.DB.Save(&user)

	c.JSON(http.StatusOK, gin.H{"message": "Bem-vindo ao plano PRO VIP!", "user": user})
}
