/*
  # Add Image Analysis Support for X-ray Scans

  1. Changes to Tables
    - Update `predictions` table
      - Add `image_url` (text) - URL to uploaded X-ray image
      - Add `analysis_regions` (jsonb) - stores highlighted problem regions
      - Add `analysis_notes` (text) - detailed findings from analysis
    
    - Update `disease_info` table
      - Add `supports_image` (boolean) - indicates if disease type supports image upload
      - Add `image_type` (text) - type of medical image (xray, ct, mri, etc.)

  2. New Data
    - Add Pneumonia X-ray analysis disease type

  3. Notes
    - Image URLs will be stored in Supabase Storage
    - Analysis regions stored as array of coordinate objects
    - Supports both form-based and image-based predictions
*/

-- Add new columns to predictions table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'predictions' AND column_name = 'image_url'
  ) THEN
    ALTER TABLE predictions ADD COLUMN image_url text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'predictions' AND column_name = 'analysis_regions'
  ) THEN
    ALTER TABLE predictions ADD COLUMN analysis_regions jsonb;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'predictions' AND column_name = 'analysis_notes'
  ) THEN
    ALTER TABLE predictions ADD COLUMN analysis_notes text;
  END IF;
END $$;

-- Add new columns to disease_info table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'disease_info' AND column_name = 'supports_image'
  ) THEN
    ALTER TABLE disease_info ADD COLUMN supports_image boolean DEFAULT false;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'disease_info' AND column_name = 'image_type'
  ) THEN
    ALTER TABLE disease_info ADD COLUMN image_type text;
  END IF;
END $$;

-- Add Pneumonia X-ray analysis
INSERT INTO disease_info (disease_type, name, description, accuracy, input_fields, supports_image, image_type) VALUES
('pneumonia', 'Pneumonia Detection', 'Analyze chest X-rays for pneumonia detection', 95.0,
  '{"fields": []}'::jsonb, true, 'xray')
ON CONFLICT (disease_type) 
DO UPDATE SET 
  supports_image = true, 
  image_type = 'xray';

-- Update existing Malaria to support images
UPDATE disease_info 
SET supports_image = true, image_type = 'microscopy'
WHERE disease_type = 'malaria';