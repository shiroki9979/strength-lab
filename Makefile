.DEFAULT_GOAL := help
.PHONY: help install dev test test-watch e2e typecheck lint format format-check debt-markers check build start clean

help: ## 列出所有指令
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-14s\033[0m %s\n", $$1, $$2}'

install: ## 依 package-lock.json 安裝相依套件
	npm ci

dev: ## 啟動開發伺服器（http://localhost:3000）
	npm run dev

test: ## 執行單元測試
	npm test

test-watch: ## 監看檔案變動並重跑測試
	npx vitest

e2e: ## 建置正式版本並執行 E2E 測試（Playwright）
	npm run test:e2e

typecheck: ## TypeScript 型別檢查
	npm run typecheck

lint: ## ESLint 檢查
	npm run lint

format: ## 用 Prettier 排版所有檔案
	npm run format

format-check: ## 檢查排版是否符合 Prettier
	npm run format:check

debt-markers: ## 檢查程式碼中的債務標記都標注了 tech-debt issue
	npm run check:debt

check: format-check lint typecheck debt-markers test ## 送 PR 前的完整檢查

build: ## 建置正式版本
	npm run build

start: build ## 建置後以正式模式啟動
	npm start

clean: ## 刪除建置產物（.next、tsbuildinfo、Playwright 報告）
	rm -rf .next tsconfig.tsbuildinfo test-results playwright-report
