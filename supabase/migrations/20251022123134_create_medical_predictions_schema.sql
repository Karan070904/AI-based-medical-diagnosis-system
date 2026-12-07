/*
  # Medical Diagnosis System Schema

  1. New Tables
    - `predictions`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references auth.users, optional for anonymous use)
      - `disease_type` (text) - diabetes, breast_cancer, heart_disease, etc.
      - `input_data` (jsonb) - stores all input parameters
      - `prediction_result` (text) - positive/negative/risk level
      - `confidence` (numeric) - prediction confidence score
      - `created_at` (timestamptz)
    
    - `disease_info`
      - `id` (uuid, primary key)
      - `disease_type` (text, unique)
      - `name` (text)
      - `description` (text)
      - `accuracy` (numeric)
      - `input_fields` (jsonb) - field definitions for the form
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on both tables
    - Anonymous users can create predictions and view disease info
    - Authenticated users can view their own predictions
    - Public read access for disease_info

  3. Notes
    - Using jsonb for flexible input storage
    - Supports both authenticated and anonymous predictions
    - Disease info stores form field definitions dynamically
*/

-- Create predictions table
CREATE TABLE IF NOT EXISTS predictions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  disease_type text NOT NULL,
  input_data jsonb NOT NULL,
  prediction_result text NOT NULL,
  confidence numeric DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Create disease_info table
CREATE TABLE IF NOT EXISTS disease_info (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  disease_type text UNIQUE NOT NULL,
  name text NOT NULL,
  description text NOT NULL,
  accuracy numeric NOT NULL,
  input_fields jsonb NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE disease_info ENABLE ROW LEVEL SECURITY;

-- Predictions policies
CREATE POLICY "Anyone can create predictions"
  ON predictions FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Users can view own predictions"
  ON predictions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Anonymous can view own predictions"
  ON predictions FOR SELECT
  TO anon
  USING (user_id IS NULL);

-- Disease info policies (public read)
CREATE POLICY "Anyone can view disease info"
  ON disease_info FOR SELECT
  TO anon, authenticated
  USING (true);
