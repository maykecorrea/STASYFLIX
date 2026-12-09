package database

import (
	"log"
	"os"
	"safevault-backend/models"

	"gorm.io/driver/sqlite"
	"gorm.io/gorm"
)

var DB *gorm.DB

func Connect() {
	dbPath := os.Getenv("DB_PATH")
	if dbPath == "" {
		dbPath = "safevault.db"
	}
	ConnectWithPath(dbPath)
}

func ConnectWithPath(dbPath string) {
	var err error
	DB, err = gorm.Open(sqlite.Open(dbPath), &gorm.Config{})
	if err != nil {
		log.Fatalf("Falha ao conectar ao banco de dados: %v", err)
	}

	log.Printf("Conectado ao SQLite (%s) com sucesso!", dbPath)

	err = DB.AutoMigrate(&models.User{}, &models.CloudFile{}, &models.SecureLink{})
	if err != nil {
		log.Fatalf("Erro na migração: %v", err)
	}
	log.Println("Migrações concluídas.")
}
