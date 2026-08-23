#!/bin/bash
# =====================================================
# CIF Alerting System - Script de deploiement
# Deploie : Supabase + Render (backend) + Vercel (frontend)
# =====================================================

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo ""
echo "============================================"
echo "  CIF Alerting System - Deploiement"
echo "============================================"
echo ""

# --- Repertoire du projet ---
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

# =====================================================
# ETAPE 1 : Supabase
# =====================================================
echo ""
echo -e "${BLUE}[1/4] BASE DE DONNEES (Supabase)${NC}"
echo "-------------------------------------------"
echo ""
echo -e "${YELLOW}Le deploiement de Supabase se fait via le navigateur.${NC}"
echo "1. Ouvre https://supabase.com/dashboard/new"
echo "2. Cree un projet :"
echo "   - Name : cif-alerting-system"
echo "   - Region : West Africa"
echo "   - Database Password : (choisis un mot de passe)"
echo ""
read -p "Colle ici ton DATABASE_URL Supabase (ou appuie Entree pour plus tard) : " DATABASE_URL

if [ -z "$DATABASE_URL" ]; then
  echo -e "${YELLOW}On continue sans Supabase. Tu pourras le configurer plus tard.${NC}"
fi

# =====================================================
# ETAPE 2 : Seed local pour tester
# =====================================================
echo ""
echo -e "${BLUE}[2/4] SEED DE LA BASE DE DONNEES${NC}"
echo "-------------------------------------------"

if [ -n "$DATABASE_URL" ]; then
  echo "Supabase detecte ! Envoi du schema SQL..."

  # Installer psql si disponible, sinon on passe
  if command -v psql &> /dev/null; then
    echo "Envoi du schema via psql..."
    PGPASSWORD=$(echo "$DATABASE_URL" | sed 's|.*:\([^@]*\)@.*|\1|') \
      psql "$DATABASE_URL" -f backend/src/db/migrate.sql 2>/dev/null && \
      echo -e "${GREEN}  Schema cree avec succes${NC}" || \
      echo -e "${YELLOW}  Schema deja existant ou erreur (normal si premiere fois)${NC}"

    echo "Envoi des donnees seed..."
    PGPASSWORD=$(echo "$DATABASE_URL" | sed 's|.*:\([^@]*\)@.*|\1|') \
      psql "$DATABASE_URL" -f backend/seed.sql 2>/dev/null && \
      echo -e "${GREEN}  Donnees inserees avec succes${NC}" || \
      echo -e "${YELLOW}  Donnees deja existantes${NC}"
  else
    echo -e "${YELLOW}psql non installe. Envoi via node...${NC}"
    cd backend
    echo "$DATABASE_URL" > .env.tmp
    echo "DATABASE_URL=$DATABASE_URL" > .env
    echo "PORT=3001" >> .env
    echo "NODE_ENV=production" >> .env
    node -e "
const { Pool } = require('pg');
const fs = require('fs');
const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
(async () => {
  const migrate = fs.readFileSync('src/db/migrate.sql', 'utf8');
  const seed = fs.readFileSync('seed.sql', 'utf8');
  await pool.query(migrate);
  console.log('Schema cree');
  await pool.query(seed);
  console.log('Donnees inserees');
  await pool.end();
})().catch(e => { console.error('Erreur:', e.message); process.exit(1); });
" 2>&1
    cd ..
    rm -f backend/.env.tmp
  fi
else
  echo "Pas de DATABASE_URL. Seed SQLite local pour dev..."
  cd backend
  rm -rf data
  node src/seed/index.js 2>&1 | tail -5
  cd ..
  echo -e "${GREEN}  Seed SQLite termine${NC}"
fi

# =====================================================
# ETAPE 3 : Backend sur Render
# =====================================================
echo ""
echo -e "${BLUE}[3/4] BACKEND (Render)${NC}"
echo "-------------------------------------------"
echo ""
echo -e "${YELLOW}Render se deploie via le navigateur (pas de CLI sans GitHub).${NC}"
echo ""
echo "1. Ouvre https://dashboard.render.com/new"
echo "2. Clique 'New' > 'Web Service'"
echo "3. Remplis :"
echo "   - Name     : cif-backend"
echo "   - Runtime   : Node"
echo "   - Build Cmd : cd backend && npm install"
echo "   - Start Cmd : cd backend && node src/index.js"
echo "4. Ajoute ces Environment Variables :"
if [ -n "$DATABASE_URL" ]; then
  echo "   - DATABASE_URL = $DATABASE_URL"
else
  echo "   - DATABASE_URL = (ton URL Supabase)"
fi
echo "   - NODE_ENV = production"
echo "   - PORT = 10000"
echo "5. Clique 'Create Web Service'"
echo ""
read -p "Colle ici ton URL Render (ex: https://cif-backend.onrender.com) : " RENDER_URL

if [ -z "$RENDER_URL" ]; then
  echo -e "${YELLOW}Pas d'URL Render. On continue, tu pourras configurer plus tard.${NC}"
  RENDER_URL="https://cif-backend.onrender.com"
fi

# =====================================================
# ETAPE 4 : Frontend sur Vercel
# =====================================================
echo ""
echo -e "${BLUE}[4/4] FRONTEND (Vercel)${NC}"
echo "-------------------------------------------"

# Mettre a jour vercel.json avec l'URL Render
echo "Mise a jour de vercel.json avec l'URL backend : $RENDER_URL"
cat > frontend/vercel.json << EOF
{
  "rewrites": [
    {
      "source": "/api/:path*",
      "destination": "$RENDER_URL/api/:path*"
    }
  ],
  "headers": [
    {
      "source": "/api/:path*",
      "headers": [
        { "key": "Access-Control-Allow-Origin", "value": "*" },
        { "key": "Access-Control-Allow-Methods", "value": "GET,POST,PUT,DELETE,OPTIONS" },
        { "key": "Access-Control-Allow-Headers", "value": "Content-Type" }
      ]
    }
  ]
}
EOF
echo -e "${GREEN}  vercel.json mis a jour${NC}"

# Verifier vercel CLI
if ! command -v vercel &> /dev/null; then
  echo -e "${YELLOW}Vercel CLI non installe. Installation...${NC}"
  npm install -g vercel@33 2>&1 | tail -3
fi

# Verifier si connecte
echo "Verification de la connexion Vercel..."
if ! vercel whoami 2>&1 | grep -q "Error\|not found\| Unauthorized"; then
  echo -e "${GREEN}Connecte a Vercel${NC}"
  echo "Deploiement du frontend..."
  cd frontend
  vercel --yes 2>&1
  cd ..
  echo ""
  echo -e "${GREEN}============================================${NC}"
  echo -e "${GREEN}  DEPLOIEMENT TERMINE !${NC}"
  echo -e "${GREEN}============================================${NC}"
else
  echo -e "${YELLOW}Pas connecte a Vercel.${NC}"
  echo ""
  echo "Lance cette commande dans ton terminal :"
  echo ""
  echo "  cd frontend && vercel login && vercel --yes"
  echo ""
  echo "Ou deploye manuellement :"
  echo "  1. Ouvre https://vercel.com/new"
  echo "  2. Importe le dossier frontend/"
  echo "  3. Framework: Vite, Root: frontend, Output: dist"
  echo "  4. Deploy"
fi

echo ""
echo "============================================"
echo "  RESUME"
echo "============================================"
echo ""
echo "  Backend  : $RENDER_URL"
echo "  Frontend : (verifie les logs ci-dessus)"
echo "  Base     : ${DATABASE_URL:-(non configuree)}"
echo ""
echo "  Fichier de config : frontend/vercel.json"
echo "  Mise a jour auto avec l'URL Render."
echo ""
