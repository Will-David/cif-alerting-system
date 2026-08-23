# Seed

## index.js

Script de peuplement de la base de donnees avec des donnees synthetiques pour le developpement et les demonstrations.

**Execution :**
```bash
npm run seed
```

**Donnees inserees :**

| Table | Quantite | Description |
|-------|----------|-------------|
| clients | 15 | Profils varies (risque faible/moyen/eleve, 2 PPE) |
| transactions | 56 | Normales + suspectes (structuring, montant eleve, velocity) |
| sanctions | 10 | Personnes (GIABA, ONU) + entities |
| rules_config | 6 | Regles de detection pre-configurees |
| alerts | 34+ | Generees automatiquement via le moteur de detection |

**Clients de reference :**
- Amadou Kone (low, 15) -- client normal, 2 comptes
- Ibrahim Toure (medium, 40) -- structuring (4 depots de 480k en 24h)
- Amina Sidibe (medium, 50) -- solde eleve (5.5M FCFA, 3 comptes)
- Hamidou Zoumarou (high, 85) -- match sanctions (Amidou Zoumarou GIABA)
- Adama Traore (medium, 55) -- PPE (Maire de Porto-Novo)
- Aboubacar Sangare (high, 90) -- velocity + montant eleve
- Sekou Diallo (medium, 45) -- PPE (Depute national)

**Sanctions de reference :**
- Amidou Zoumarou (GIABA, Benin) -- aliases : Hamidou, Amidou Zoumarrou
- Moussa Issaka Cisse (GIABA) -- aliases : Moussa Cisse
- Ibrahim Sangare (GIABA) -- alias : Aboubacar Sangare
- Binta Diallo-Sow (ONU) -- aliases : Binta Diallo

**Le script :**
1. Vide les tables existantes
2. Insere les donnees
3. Execute le moteur de detection sur chaque transaction
4. Genere les alertes automatiquement
5. Sauvegarde la base sur disque
