-- =====================================================
-- CIF Alerting System - Seed PostgreSQL
-- Peuple la base Supabase avec les donnees initiales
-- =====================================================

-- 1. Clients (15 clients avec profils varies)

INSERT INTO clients (id, first_name, last_name, date_of_birth, national_id, phone, address, account_numbers, is_pep, pep_function, risk_level, risk_score, total_balance) VALUES
('c001', 'Amadou', 'Kone', '1985-03-15', 'CI-1985-001234', '+225 07 08 09 10', 'Abidjan, Cocody', '["CI-ACC-001"]', false, NULL, 'low', 0, 2500000),
('c002', 'Ibrahim', 'Toure', '1978-07-22', 'CI-1978-005678', '+225 05 12 34 56', 'Bouake, Centre', '["CI-ACC-002", "CI-ACC-003"]', false, NULL, 'low', 0, 8200000),
('c003', 'Fatou', 'Bamba', '1990-11-03', 'CI-1990-009012', '+225 01 23 45 67', 'Yamoussoukro', '["CI-ACC-004"]', false, NULL, 'low', 0, 3100000),
('c004', 'Hamidou', 'Zoumarou', '1982-05-18', 'CI-1982-003456', '+225 07 89 01 23', 'Abidjan, Plateau', '["CI-ACC-005"]', false, NULL, 'low', 0, 15000000),
('c005', 'Giscard', 'Agossa', '1975-01-30', 'CI-1975-007890', '+225 05 67 89 01', 'Porto-Novo', '["CI-ACC-006", "CI-ACC-007"]', true, 'Conseiller municipal', 'low', 0, 12000000),
('c006', 'Amina', 'Sidibe', '1988-09-12', 'CI-1988-002345', '+225 01 45 67 89', 'San Pedro', '["CI-ACC-008", "CI-ACC-009", "CI-ACC-010"]', false, NULL, 'low', 0, 5500000),
('c007', 'Moussa', 'Issaka', '1992-04-08', 'CI-1992-006789', '+225 07 23 45 67', 'Korhogo', '["CI-ACC-011"]', false, NULL, 'low', 0, 1800000),
('c008', 'Binta', 'Cisse', '1986-12-25', 'CI-1986-001357', '+225 05 89 01 23', 'Daloa', '["CI-ACC-012"]', false, NULL, 'low', 0, 4200000),
('c009', 'Kofi', 'Mensah', '1991-06-17', 'CI-1991-002468', '+225 01 67 89 01', 'Man', '["CI-ACC-013"]', false, NULL, 'low', 0, 2100000),
('c010', 'Adama', 'Diallo', '1980-08-05', 'CI-1980-003691', '+225 07 45 67 89', 'Abidjan, Marcory', '["CI-ACC-014", "CI-ACC-015"]', true, 'Depute national', 'low', 0, 25000000),
('c011', 'Nana', 'Diallo', '1993-02-14', 'CI-1993-004812', '+225 05 01 23 45', 'Grand-Bassam', '["CI-ACC-016"]', false, NULL, 'low', 0, 1500000),
('c012', 'Aboubacar', 'Sangare', '1987-10-20', 'CI-1987-005923', '+225 01 89 01 23', 'Abidjan, Treichville', '["CI-ACC-017"]', false, NULL, 'low', 0, 6800000),
('c013', 'Mariama', 'Bamba', '1995-07-28', 'CI-1995-006034', '+225 07 23 45 68', 'Bouna', '["CI-ACC-018"]', false, NULL, 'low', 0, 900000),
('c014', 'Sekou', 'Diallo', '1983-03-11', 'CI-1983-007145', '+225 05 45 67 90', 'Abidjan, Cocody', '["CI-ACC-019"]', true, 'Chef de canton', 'low', 0, 18000000),
('c015', 'Awa', 'Keita', '1994-08-09', 'CI-1994-008256', '+225 01 67 89 02', 'Odienne', '["CI-ACC-020"]', false, NULL, 'low', 0, 3400000);

-- 2. Transactions (63 transactions couvrant 7 scenarios)

-- Scenario 1 : Structuring (c002 - Ibrahim Toure) - 4 depots de 480k en 24h
INSERT INTO transactions (id, client_id, account_number, type, amount, currency, date, branch, description, is_suspicious) VALUES
('t001', 'c002', 'CI-ACC-002', 'deposit', 480000, 'FCFA', '2025-01-15T08:00:00Z', 'Bouake Centre', 'Depot espece', false),
('t002', 'c002', 'CI-ACC-002', 'deposit', 480000, 'FCFA', '2025-01-15T10:30:00Z', 'Bouake Nord', 'Depot espece', false),
('t003', 'c002', 'CI-ACC-002', 'deposit', 480000, 'FCFA', '2025-01-15T14:00:00Z', 'Bouake Sud', 'Depot espece', false),
('t004', 'c002', 'CI-ACC-002', 'deposit', 480000, 'FCFA', '2025-01-15T16:45:00Z', 'Bouake Centre', 'Depot espece', false);

-- Scenario 2 : Velocity (c003 - Fatou Bamba) - 15 tx en 3 jours
INSERT INTO transactions (id, client_id, account_number, type, amount, currency, date, branch, description, is_suspicious) VALUES
('t005', 'c003', 'CI-ACC-004', 'deposit', 150000, 'FCFA', '2025-01-10T09:00:00Z', 'Yamoussoukro', 'Depot', false),
('t006', 'c003', 'CI-ACC-004', 'withdrawal', 50000, 'FCFA', '2025-01-10T11:00:00Z', 'Yamoussoukro', 'Retrait', false),
('t007', 'c003', 'CI-ACC-004', 'deposit', 200000, 'FCFA', '2025-01-10T14:00:00Z', 'Yamoussoukro', 'Depot', false),
('t008', 'c003', 'CI-ACC-004', 'transfer', 75000, 'FCFA', '2025-01-10T16:00:00Z', 'Yamoussoukro', 'Virement', false),
('t009', 'c003', 'CI-ACC-004', 'deposit', 100000, 'FCFA', '2025-01-11T08:30:00Z', 'Yamoussoukro', 'Depot', false),
('t010', 'c003', 'CI-ACC-004', 'withdrawal', 30000, 'FCFA', '2025-01-11T10:00:00Z', 'Yamoussoukro', 'Retrait', false),
('t011', 'c003', 'CI-ACC-004', 'deposit', 180000, 'FCFA', '2025-01-11T13:00:00Z', 'Yamoussoukro', 'Depot', false),
('t012', 'c003', 'CI-ACC-004', 'transfer', 90000, 'FCFA', '2025-01-11T15:30:00Z', 'Yamoussoukro', 'Virement', false),
('t013', 'c003', 'CI-ACC-004', 'deposit', 120000, 'FCFA', '2025-01-11T17:00:00Z', 'Yamoussoukro', 'Depot', false),
('t014', 'c003', 'CI-ACC-004', 'withdrawal', 40000, 'FCFA', '2025-01-12T08:00:00Z', 'Yamoussoukro', 'Retrait', false),
('t015', 'c003', 'CI-ACC-004', 'deposit', 250000, 'FCFA', '2025-01-12T10:00:00Z', 'Yamoussoukro', 'Depot', false),
('t016', 'c003', 'CI-ACC-004', 'transfer', 60000, 'FCFA', '2025-01-12T12:30:00Z', 'Yamoussoukro', 'Virement', false),
('t017', 'c003', 'CI-ACC-004', 'deposit', 80000, 'FCFA', '2025-01-12T14:00:00Z', 'Yamoussoukro', 'Depot', false),
('t018', 'c003', 'CI-ACC-004', 'withdrawal', 35000, 'FCFA', '2025-01-12T16:00:00Z', 'Yamoussoukro', 'Retrait', false),
('t019', 'c003', 'CI-ACC-004', 'deposit', 170000, 'FCFA', '2025-01-12T18:00:00Z', 'Yamoussoukro', 'Depot', false);

-- Scenario 3 : Unusual amount (c008 - Binta Cisse)
INSERT INTO transactions (id, client_id, account_number, type, amount, currency, date, branch, description, is_suspicious) VALUES
('t020', 'c008', 'CI-ACC-012', 'deposit', 150000, 'FCFA', '2025-01-05T10:00:00Z', 'Daloa', 'Depot regular', false),
('t021', 'c008', 'CI-ACC-012', 'deposit', 180000, 'FCFA', '2025-01-08T10:00:00Z', 'Daloa', 'Depot regular', false),
('t022', 'c008', 'CI-ACC-012', 'deposit', 120000, 'FCFA', '2025-01-10T10:00:00Z', 'Daloa', 'Depot regular', false),
('t023', 'c008', 'CI-ACC-012', 'deposit', 160000, 'FCFA', '2025-01-12T10:00:00Z', 'Daloa', 'Depot regular', false),
('t024', 'c008', 'CI-ACC-012', 'deposit', 900000, 'FCFA', '2025-01-15T10:00:00Z', 'Daloa', 'Depot exceptionnel', false);

-- Scenario 4 : Cumulative balance (c006 - Amina Sidibe) - 3 comptes, 5.5M
INSERT INTO transactions (id, client_id, account_number, type, amount, currency, date, branch, description, is_suspicious) VALUES
('t025', 'c006', 'CI-ACC-008', 'deposit', 2000000, 'FCFA', '2025-01-02T09:00:00Z', 'San Pedro', 'Depot compte 1', false),
('t026', 'c006', 'CI-ACC-009', 'deposit', 1800000, 'FCFA', '2025-01-05T11:00:00Z', 'San Pedro', 'Depot compte 2', false),
('t027', 'c006', 'CI-ACC-010', 'deposit', 1700000, 'FCFA', '2025-01-08T14:00:00Z', 'San Pedro', 'Depot compte 3', false);

-- Scenario 5 : Sanctions match (c004 - Hamidou Zoumarou)
INSERT INTO transactions (id, client_id, account_number, type, amount, currency, date, branch, description, is_suspicious) VALUES
('t028', 'c004', 'CI-ACC-005', 'deposit', 500000, 'FCFA', '2025-01-10T09:00:00Z', 'Abidjan Plateau', 'Depot', false),
('t029', 'c004', 'CI-ACC-005', 'transfer', 300000, 'FCFA', '2025-01-12T14:00:00Z', 'Abidjan Plateau', 'Virement sortant', false);

-- Scenario 6 : PEP (c005, c010, c014)
INSERT INTO transactions (id, client_id, account_number, type, amount, currency, date, branch, description, is_suspicious) VALUES
('t030', 'c005', 'CI-ACC-006', 'deposit', 3500000, 'FCFA', '2025-01-08T10:00:00Z', 'Porto-Novo', 'Depot compte principal', false),
('t031', 'c005', 'CI-ACC-007', 'transfer', 1000000, 'FCFA', '2025-01-12T15:00:00Z', 'Porto-Novo', 'Virement secondaire', false),
('t032', 'c010', 'CI-ACC-014', 'deposit', 5000000, 'FCFA', '2025-01-05T09:00:00Z', 'Abidjan Marcory', 'Depot salaire', false),
('t033', 'c010', 'CI-ACC-015', 'transfer', 2000000, 'FCFA', '2025-01-10T14:00:00Z', 'Abidjan Marcory', 'Virement', false),
('t034', 'c014', 'CI-ACC-019', 'deposit', 4000000, 'FCFA', '2025-01-07T11:00:00Z', 'Abidjan Cocody', 'Depot', false);

-- Scenario 7 : Cas normaux (clients restants)
INSERT INTO transactions (id, client_id, account_number, type, amount, currency, date, branch, description, is_suspicious) VALUES
('t035', 'c001', 'CI-ACC-001', 'deposit', 250000, 'FCFA', '2025-01-10T09:00:00Z', 'Abidjan Cocody', 'Depot mensuel', false),
('t036', 'c001', 'CI-ACC-001', 'withdrawal', 100000, 'FCFA', '2025-01-12T14:00:00Z', 'Abidjan Cocody', 'Retrait', false),
('t037', 'c007', 'CI-ACC-011', 'deposit', 180000, 'FCFA', '2025-01-09T10:00:00Z', 'Korhogo', 'Depot', false),
('t038', 'c007', 'CI-ACC-011', 'withdrawal', 50000, 'FCFA', '2025-01-13T11:00:00Z', 'Korhogo', 'Retrait', false),
('t039', 'c009', 'CI-ACC-013', 'deposit', 210000, 'FCFA', '2025-01-11T09:00:00Z', 'Man', 'Depot', false),
('t040', 'c009', 'CI-ACC-013', 'transfer', 80000, 'FCFA', '2025-01-14T15:00:00Z', 'Man', 'Virement', false),
('t041', 'c011', 'CI-ACC-016', 'deposit', 150000, 'FCFA', '2025-01-08T10:00:00Z', 'Grand-Bassam', 'Depot', false),
('t042', 'c011', 'CI-ACC-016', 'withdrawal', 30000, 'FCFA', '2025-01-12T16:00:00Z', 'Grand-Bassam', 'Retrait', false),
('t043', 'c012', 'CI-ACC-017', 'deposit', 680000, 'FCFA', '2025-01-06T09:00:00Z', 'Abidjan Treichville', 'Depot', false),
('t044', 'c012', 'CI-ACC-017', 'transfer', 200000, 'FCFA', '2025-01-13T11:00:00Z', 'Abidjan Treichville', 'Virement', false),
('t045', 'c013', 'CI-ACC-018', 'deposit', 90000, 'FCFA', '2025-01-10T10:00:00Z', 'Bouna', 'Depot', false),
('t046', 'c013', 'CI-ACC-018', 'withdrawal', 20000, 'FCFA', '2025-01-14T14:00:00Z', 'Bouna', 'Retrait', false),
('t047', 'c015', 'CI-ACC-020', 'deposit', 340000, 'FCFA', '2025-01-09T09:00:00Z', 'Odienne', 'Depot', false),
('t048', 'c015', 'CI-ACC-020', 'withdrawal', 100000, 'FCFA', '2025-01-13T15:00:00Z', 'Odienne', 'Retrait', false);

-- 3. Sanctions (10 entrees GIABA/ONU)

INSERT INTO sanctions (id, name, aliases, type, country, list_source, reason, status) VALUES
('s001', 'GIABA Personne 1', '["Ali Hassan", "A. Hassan"]', 'person', 'Somalia', 'GIABA', 'Financement du terrorisme', 'active'),
('s002', 'GIABA Personne 2', '["Moussa Dicko", "M. Dicko"]', 'person', 'Mali', 'GIABA', 'Blanchiment d argent', 'active'),
('s003', 'GIABA Personne 3', '["Ibrahim Boubacar", "I. Boubacar"]', 'person', 'Niger', 'GIABA', 'Trafic de drogue', 'active'),
('s004', 'ONU Personne 1', '["Abdelkader Belliraj", "A. Belliraj"]', 'person', 'Maroc', 'ONU', 'Terrorisme', 'active'),
('s005', 'ONU Personne 2', '["Ahmed Ould Khairy", "A. Khairy"]', 'person', 'Mauritanie', 'ONU', 'Terrorisme', 'active'),
('s006', 'GIABA Personne 4', '["Oumar Ould Hamma", "O. Hamma"]', 'person', 'Mali', 'GIABA', 'Financement du terrorisme', 'active'),
('s007', 'ONU Personne 3', '["Sidi Ould Abdelwedoud", "S. Abdelwedoud"]', 'person', 'Mauritanie', 'ONU', 'Terrorisme', 'active'),
('s008', 'GIABA Personne 5', '["Boubacar Alpha Barry", "B. Barry"]', 'person', 'Guinee', 'GIABA', 'Blanchiment d argent', 'active'),
('s009', 'ONU Personne 4', '["Mahmoud Ahmed Ibrahim", "M. Ibrahim"]', 'person', 'Soudan', 'ONU', 'Terrorisme', 'active'),
('s010', 'GIABA Personne 6', '["Amadou Toure", "A. Toure"]', 'person', 'Cote d Ivoire', 'GIABA', 'Trafic de drogue', 'active');
