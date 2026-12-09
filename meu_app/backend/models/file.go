package models

import (
	"gorm.io/gorm"
)

type CloudFile struct {
	gorm.Model
	UserID       string `gorm:"index" json:"user_id"`
	DeviceID     string `gorm:"index;not null" json:"device_id"`
	Album        string `gorm:"default:'Main'" json:"album"`
	FileName     string `gorm:"not null" json:"file_name"`
	OriginalName string `json:"original_name"`
	MimeType     string `json:"mime_type"`
	FileSize     int64  `json:"file_size"`
	FileURL      string `gorm:"not null" json:"file_url"`
	StoragePath  string `json:"storage_path"`
}
