package controllers

import (
	"os"
	"path/filepath"
	"regexp"
	"strings"
)

var safeSegmentRegex = regexp.MustCompile(`[^a-zA-Z0-9._\- ]+`)

// SanitizeSegment removes path traversal characters and unsafe filesystem bytes.
func SanitizeSegment(raw string, fallback string) string {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		return fallback
	}
	cleaned := filepath.Base(strings.ReplaceAll(trimmed, "\\", "/"))
	cleaned = strings.ReplaceAll(cleaned, "..", "")
	cleaned = safeSegmentRegex.ReplaceAllString(cleaned, "_")
	cleaned = strings.Trim(cleaned, ". ")
	if cleaned == "" || cleaned == "." {
		return fallback
	}
	return cleaned
}

func GetStorageDir() string {
	dir := strings.TrimSpace(os.Getenv("STORAGE_DIR"))
	if dir == "" {
		dir = "./storage"
	}
	return dir
}

func GetPublicBaseURL() string {
	base := strings.TrimSpace(os.Getenv("PUBLIC_BASE_URL"))
	if base == "" {
		base = "http://localhost:8080"
	}
	return strings.TrimRight(base, "/")
}

func GetSigningSecret() string {
	secret := strings.TrimSpace(os.Getenv("STORAGE_SIGNING_SECRET"))
	if secret == "" {
		secret = "dev-local-signing-secret-change-in-production"
	}
	return secret
}
