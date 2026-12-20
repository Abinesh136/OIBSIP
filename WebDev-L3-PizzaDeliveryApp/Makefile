.PHONY: help install env dev dev-server dev-client start build seed clean

APP_NAME := Forno Vivo (WebDev-L3-PizzaDeliveryApp)

help: ## Show available Make targets
	@echo "$(APP_NAME) - Available commands:"
	@echo "  make install      Install backend and frontend dependencies"
	@echo "  make env          Create server/.env from server/.env.example if missing"
	@echo "  make dev          Run backend and frontend dev servers concurrently"
	@echo "  make dev-server   Run backend server in watch mode (port 5000)"
	@echo "  make dev-client   Run React + Vite frontend dev server (port 5173)"
	@echo "  make start        Start backend production server (port 5000)"
	@echo "  make build        Build React frontend for production"
	@echo "  make seed         Seed MongoDB with default admin, customer, inventory & pizzas"
	@echo "  make clean        Remove build artifacts and local embedded DB data"

install: ## Install dependencies for root, server, and client
	npm install --prefix server
	npm install --prefix client

env: ## Copy server/.env.example to server/.env if it does not exist
	@if [ ! -f server/.env ]; then cp server/.env.example server/.env && echo "Created server/.env from server/.env.example"; else echo "server/.env already exists"; fi

dev: ## Start both backend and frontend dev servers concurrently
	npm run dev

dev-server: ## Start backend API + Socket.IO server in dev mode
	npm run dev --prefix server

dev-client: ## Start React + Vite frontend dev server
	npm run dev --prefix client

start: ## Start backend server (serves API + built client/dist if present)
	npm start --prefix server

build: ## Build production React frontend bundle
	npm run build --prefix client

seed: ## Seed database with sample menu, inventory, admin, and customer accounts
	npm run seed --prefix server

clean: ## Remove built frontend bundle and local embedded DB files
	rm -rf client/dist server/data
