/*
  # Cr\u00e9ation des tables pour l'application d'audit

  ## Tables cr\u00e9\u00e9es
  
  ### 1. `app_state`
  - `id` (uuid, primary key) - Identifiant unique
  - `user_id` (uuid) - R\u00e9f\u00e9rence utilisateur (pour futur auth)
  - `data` (jsonb) - Tout l'\u00e9tat de l'application en JSON
  - `created_at` (timestamptz) - Date de cr\u00e9ation
  - `updated_at` (timestamptz) - Derni\u00e8re mise \u00e0 jour
  
  ### 2. `history_items`
  - `id` (uuid, primary key) - Identifiant unique
  - `user_id` (uuid) - R\u00e9f\u00e9rence utilisateur
  - `process_name` (text) - Nom du process
  - `process_time` (integer) - Temps total du process en secondes
  - `custom_fields` (jsonb) - Champs personnalis\u00e9s
  - `incidents` (jsonb) - Liste des incidents
  - `completed_at` (timestamptz) - Date de compl\u00e9tion
  - `created_at` (timestamptz) - Date de cr\u00e9ation
  
  ### 3. `templates`
  - `id` (uuid, primary key) - Identifiant unique
  - `user_id` (uuid) - R\u00e9f\u00e9rence utilisateur
  - `name` (text) - Nom du template
  - `process_name` (text) - Nom du process par d\u00e9faut
  - `fields` (jsonb) - Champs du template
  - `incident_fields` (jsonb) - Champs incidents
  - `custom_labels` (jsonb) - Labels personnalis\u00e9s
  - `created_at` (timestamptz) - Date de cr\u00e9ation
  
  ### 4. `settings`
  - `id` (uuid, primary key) - Identifiant unique
  - `user_id` (uuid) - R\u00e9f\u00e9rence utilisateur
  - `data` (jsonb) - Param\u00e8tres de l'application
  - `updated_at` (timestamptz) - Derni\u00e8re mise \u00e0 jour

  ## S\u00e9curit\u00e9
  - RLS activ\u00e9 sur toutes les tables
  - Acc\u00e8s public pour l'instant (auth \u00e0 impl\u00e9menter plus tard)
*/

-- Table pour l'\u00e9tat global de l'application
CREATE TABLE IF NOT EXISTS app_state (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid DEFAULT NULL,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Table pour l'historique des process
CREATE TABLE IF NOT EXISTS history_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid DEFAULT NULL,
  process_name text NOT NULL,
  process_time integer DEFAULT 0,
  custom_fields jsonb DEFAULT '[]'::jsonb,
  incidents jsonb DEFAULT '[]'::jsonb,
  completed_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- Table pour les templates
CREATE TABLE IF NOT EXISTS templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid DEFAULT NULL,
  name text NOT NULL,
  process_name text DEFAULT '',
  fields jsonb DEFAULT '[]'::jsonb,
  incident_fields jsonb DEFAULT '[]'::jsonb,
  custom_labels jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

-- Table pour les param\u00e8tres
CREATE TABLE IF NOT EXISTS settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid DEFAULT NULL,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz DEFAULT now()
);

-- Activer RLS sur toutes les tables
ALTER TABLE app_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE history_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

-- Politiques d'acc\u00e8s public (temporaire - \u00e0 s\u00e9curiser avec auth plus tard)
CREATE POLICY "Allow public read access to app_state"
  ON app_state FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow public insert access to app_state"
  ON app_state FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Allow public update access to app_state"
  ON app_state FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow public read access to history_items"
  ON history_items FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow public insert access to history_items"
  ON history_items FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Allow public update access to history_items"
  ON history_items FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow public delete access to history_items"
  ON history_items FOR DELETE
  TO public
  USING (true);

CREATE POLICY "Allow public read access to templates"
  ON templates FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow public insert access to templates"
  ON templates FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Allow public update access to templates"
  ON templates FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow public delete access to templates"
  ON templates FOR DELETE
  TO public
  USING (true);

CREATE POLICY "Allow public read access to settings"
  ON settings FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow public insert access to settings"
  ON settings FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Allow public update access to settings"
  ON settings FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);

-- Index pour am\u00e9liorer les performances
CREATE INDEX IF NOT EXISTS idx_history_items_completed_at ON history_items(completed_at DESC);
CREATE INDEX IF NOT EXISTS idx_history_items_user_id ON history_items(user_id);
CREATE INDEX IF NOT EXISTS idx_templates_user_id ON templates(user_id);
CREATE INDEX IF NOT EXISTS idx_settings_user_id ON settings(user_id);