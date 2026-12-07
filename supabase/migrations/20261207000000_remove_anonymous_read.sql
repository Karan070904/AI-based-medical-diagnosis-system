-- The previous policy let anyone holding the public anon key read every anonymous
-- prediction, including the health values entered. The app only needs to insert.
DROP POLICY IF EXISTS "Anonymous can view own predictions" ON predictions;
