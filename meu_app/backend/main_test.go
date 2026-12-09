package main

import (
	"archive/zip"
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"path/filepath"
	"safevault-backend/database"
	"testing"

	"github.com/gin-gonic/gin"
)

func setupTestServer(t *testing.T) *gin.Engine {
	t.Helper()
	gin.SetMode(gin.TestMode)
	tmpDir := t.TempDir()
	t.Setenv("STORAGE_DIR", filepath.Join(tmpDir, "storage"))
	t.Setenv("STORAGE_SIGNING_SECRET", "test-secret-123")
	t.Setenv("REVENUECAT_WEBHOOK_SECRET", "rc-secret-456")
	t.Setenv("ADMIN_API_KEY", "admin-key-789")
	t.Setenv("ALLOW_DEV_UPGRADE", "false")

	database.ConnectWithPath(filepath.Join(tmpDir, "test.db"))
	return SetupRouter()
}

func TestMultiDeviceBackupAndDesktopZipExport(t *testing.T) {
	r := setupTestServer(t)

	// 1. Register Device A under User UID
	regBody := `{"device_id":"device_A","user_id":"uid_alice","email":"alice@stashflix.app"}`
	req := httptest.NewRequest(http.MethodPost, "/api/auth/register", bytes.NewBufferString(regBody))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 on register, got %d: %s", w.Code, w.Body.String())
	}

	// 2. Direct upgrade must be blocked when ALLOW_DEV_UPGRADE=false
	req = httptest.NewRequest(http.MethodPost, "/api/subscriptions/upgrade", bytes.NewBufferString(regBody))
	req.Header.Set("Content-Type", "application/json")
	w = httptest.NewRecorder()
	r.ServeHTTP(w, req)
	if w.Code != http.StatusForbidden {
		t.Fatalf("expected 403 on blocked dev upgrade, got %d", w.Code)
	}

	// 3. Start 7-day trial
	req = httptest.NewRequest(http.MethodPost, "/api/subscriptions/trial", bytes.NewBufferString(regBody))
	req.Header.Set("Content-Type", "application/json")
	w = httptest.NewRecorder()
	r.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 on trial, got %d: %s", w.Code, w.Body.String())
	}

	// 4. Request presigned URL
	req = httptest.NewRequest(http.MethodGet, "/api/storage/presigned-url?device_id=device_A&user_id=uid_alice&filename=foto1.jpg&album=Ferias&original_name=praia.jpg", nil)
	w = httptest.NewRecorder()
	r.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 on presigned url, got %d: %s", w.Code, w.Body.String())
	}

	var presignedResp struct {
		PresignedURL string `json:"presigned_url"`
	}
	if err := json.Unmarshal(w.Body.Bytes(), &presignedResp); err != nil {
		t.Fatalf("failed to parse presigned response: %v", err)
	}

	parsedURL, err := url.Parse(presignedResp.PresignedURL)
	if err != nil {
		t.Fatalf("invalid presigned url: %v", err)
	}

	// 5. Tampered signature must fail (403)
	badQuery := parsedURL.Query()
	badQuery.Set("signature", "tampered-sig")
	req = httptest.NewRequest(http.MethodPut, parsedURL.Path+"?"+badQuery.Encode(), bytes.NewBufferString("FAKE_BYTES"))
	w = httptest.NewRecorder()
	r.ServeHTTP(w, req)
	if w.Code != http.StatusForbidden {
		t.Fatalf("expected 403 on tampered HMAC signature, got %d", w.Code)
	}

	// 6. Valid signed PUT persists real file bytes
	payload := []byte("REAL_IMAGE_CONTENT_BYTES_12345")
	req = httptest.NewRequest(http.MethodPut, parsedURL.RequestURI(), bytes.NewReader(payload))
	w = httptest.NewRecorder()
	r.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 on valid presigned PUT, got %d: %s", w.Code, w.Body.String())
	}

	// 7. Device B logs into same user_id and lists user's cloud files
	req = httptest.NewRequest(http.MethodGet, "/api/backup/user/uid_alice", nil)
	req.Header.Set("X-User-ID", "uid_alice")
	w = httptest.NewRecorder()
	r.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 listing user files, got %d: %s", w.Code, w.Body.String())
	}

	var listResp struct {
		Total int `json:"total"`
	}
	_ = json.Unmarshal(w.Body.Bytes(), &listResp)
	if listResp.Total != 1 {
		t.Fatalf("expected 1 cloud file for uid_alice, got %d", listResp.Total)
	}

	// 8. Desktop ZIP export returns valid archive with Ferias/praia.jpg
	req = httptest.NewRequest(http.MethodGet, "/api/backup/export-zip/uid_alice", nil)
	req.Header.Set("X-User-ID", "uid_alice")
	w = httptest.NewRecorder()
	r.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 on ZIP export, got %d: %s", w.Code, w.Body.String())
	}

	zr, err := zip.NewReader(bytes.NewReader(w.Body.Bytes()), int64(w.Body.Len()))
	if err != nil {
		t.Fatalf("expected valid ZIP archive, got error: %v", err)
	}
	if len(zr.File) != 1 || zr.File[0].Name != "Ferias/praia.jpg" {
		t.Fatalf("unexpected ZIP contents: %+v", zr.File)
	}

	// 9. Unauthorized webhook & admin stats must be rejected
	req = httptest.NewRequest(http.MethodGet, "/api/admin/stats", nil)
	w = httptest.NewRecorder()
	r.ServeHTTP(w, req)
	if w.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 without admin key, got %d", w.Code)
	}

	req = httptest.NewRequest(http.MethodGet, "/api/admin/stats", nil)
	req.Header.Set("X-Admin-Key", "admin-key-789")
	w = httptest.NewRecorder()
	r.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 with valid admin key, got %d", w.Code)
	}

	_ = os.RemoveAll(os.Getenv("STORAGE_DIR"))
}
