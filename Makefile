.PHONY: help install env dev dev-server dev-client start build seed clean

PROJECT_DIR := WebDev-L3-PizzaDeliveryApp

help: ## Show available Make targets
	@$(MAKE) -C $(PROJECT_DIR) help

install: ## Install backend and frontend dependencies
	@$(MAKE) -C $(PROJECT_DIR) install

env: ## Create server/.env from server/.env.example if missing
	@$(MAKE) -C $(PROJECT_DIR) env

dev: ## Run backend and frontend dev servers concurrently
	@$(MAKE) -C $(PROJECT_DIR) dev

dev-server: ## Run backend dev server (port 5000)
	@$(MAKE) -C $(PROJECT_DIR) dev-server

dev-client: ## Run frontend dev server (port 5173)
	@$(MAKE) -C $(PROJECT_DIR) dev-client

start: ## Start backend server (port 5000)
	@$(MAKE) -C $(PROJECT_DIR) start

build: ## Build React frontend for production
	@$(MAKE) -C $(PROJECT_DIR) build

seed: ## Seed MongoDB with default data
	@$(MAKE) -C $(PROJECT_DIR) seed

clean: ## Remove build artifacts and local embedded DB data
	@$(MAKE) -C $(PROJECT_DIR) clean
