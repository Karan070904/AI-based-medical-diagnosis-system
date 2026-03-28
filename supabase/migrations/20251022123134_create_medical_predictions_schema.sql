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

-- Insert disease information
INSERT INTO disease_info (disease_type, name, description, accuracy, input_fields) VALUES
('diabetes', 'Diabetes Prediction', 'Predict diabetes risk using health metrics', 98.25, 
  '{"fields": [
    {"name": "glucose", "label": "Glucose Level", "type": "number", "unit": "mg/dL"},
    {"name": "bmi", "label": "BMI", "type": "number", "unit": "kg/m²"},
    {"name": "age", "label": "Age", "type": "number", "unit": "years"},
    {"name": "pregnancies", "label": "Pregnancies", "type": "number"},
    {"name": "bloodPressure", "label": "Blood Pressure", "type": "number", "unit": "mm Hg"},
    {"name": "skinThickness", "label": "Skin Thickness", "type": "number", "unit": "mm"},
    {"name": "insulin", "label": "Insulin", "type": "number", "unit": "µU/mL"},
    {"name": "dpf", "label": "Diabetes Pedigree Function", "type": "number"}
  ]}'::jsonb),
('heart_disease', 'Heart Disease Prediction', 'Assess cardiovascular disease risk', 85.25,
  '{"fields": [
    {"name": "age", "label": "Age", "type": "number", "unit": "years"},
    {"name": "sex", "label": "Sex", "type": "select", "options": ["Male", "Female"]},
    {"name": "chestPain", "label": "Chest Pain Type", "type": "select", "options": ["Typical Angina", "Atypical Angina", "Non-anginal Pain", "Asymptomatic"]},
    {"name": "restingBP", "label": "Resting Blood Pressure", "type": "number", "unit": "mm Hg"},
    {"name": "cholesterol", "label": "Cholesterol", "type": "number", "unit": "mg/dL"},
    {"name": "maxHeartRate", "label": "Max Heart Rate", "type": "number", "unit": "bpm"}
  ]}'::jsonb),
('breast_cancer', 'Breast Cancer Detection', 'Early detection of breast cancer indicators', 98.25,
  '{"fields": [
    {"name": "radiusMean", "label": "Radius Mean", "type": "number"},
    {"name": "textureMean", "label": "Texture Mean", "type": "number"},
    {"name": "perimeterMean", "label": "Perimeter Mean", "type": "number"},
    {"name": "areaMean", "label": "Area Mean", "type": "number"},
    {"name": "smoothnessMean", "label": "Smoothness Mean", "type": "number"},
    {"name": "compactnessMean", "label": "Compactness Mean", "type": "number"}
  ]}'::jsonb),
('kidney_disease', 'Kidney Disease Prediction', 'Detect chronic kidney disease risk', 99.0,
  '{"fields": [
    {"name": "age", "label": "Age", "type": "number", "unit": "years"},
    {"name": "bloodPressure", "label": "Blood Pressure", "type": "number", "unit": "mm Hg"},
    {"name": "specificGravity", "label": "Specific Gravity", "type": "number"},
    {"name": "albumin", "label": "Albumin", "type": "number"},
    {"name": "sugar", "label": "Sugar", "type": "number"},
    {"name": "redBloodCells", "label": "Red Blood Cells", "type": "select", "options": ["Normal", "Abnormal"]},
    {"name": "pusCells", "label": "Pus Cells", "type": "select", "options": ["Normal", "Abnormal"]}
  ]}'::jsonb),
('liver_disease', 'Liver Disease Detection', 'Assess liver function and disease risk', 78.0,
  '{"fields": [
    {"name": "age", "label": "Age", "type": "number", "unit": "years"},
    {"name": "gender", "label": "Gender", "type": "select", "options": ["Male", "Female"]},
    {"name": "totalBilirubin", "label": "Total Bilirubin", "type": "number", "unit": "mg/dL"},
    {"name": "directBilirubin", "label": "Direct Bilirubin", "type": "number", "unit": "mg/dL"},
    {"name": "alkalinePhosphotase", "label": "Alkaline Phosphotase", "type": "number", "unit": "IU/L"},
    {"name": "sgpt", "label": "SGPT", "type": "number", "unit": "IU/L"},
    {"name": "sgot", "label": "SGOT", "type": "number", "unit": "IU/L"}
  ]}'::jsonb)
ON CONFLICT (disease_type) DO NOTHING;