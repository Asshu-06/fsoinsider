-- Add vacancy_alerts storage bucket for PDF uploads

-- Create vacancy_alerts bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('vacancy_alerts', 'vacancy_alerts', true)
ON CONFLICT (id) DO NOTHING;

-- Create permissive policy for vacancy_alerts bucket
CREATE POLICY "Public Access for vacancy_alerts bucket"
ON storage.objects FOR ALL
USING (bucket_id = 'vacancy_alerts');
