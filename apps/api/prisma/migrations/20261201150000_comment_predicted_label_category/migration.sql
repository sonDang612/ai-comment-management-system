-- AlterTable
ALTER TABLE "comments" ADD COLUMN "predicted_label" VARCHAR(16),
ADD COLUMN "predicted_category" VARCHAR(32);

-- Backfill from the stored scores of the two-head classifier
UPDATE "comments" AS c
SET "predicted_label" = (
    SELECT split_part(score->>'label', ':', 2)
    FROM jsonb_array_elements(c."ai_scores") AS score
    WHERE score->>'label' LIKE 'label:%'
    ORDER BY (score->>'score')::double precision DESC
    LIMIT 1
  ),
  "predicted_category" = (
    SELECT split_part(score->>'label', ':', 2)
    FROM jsonb_array_elements(c."ai_scores") AS score
    WHERE score->>'label' LIKE 'category:%'
    ORDER BY (score->>'score')::double precision DESC
    LIMIT 1
  )
WHERE jsonb_typeof(c."ai_scores") = 'array';

-- Backfill from the stored scores of the legacy single-head classifier (valid / question / invalid)
UPDATE "comments" AS c
SET "predicted_label" = CASE WHEN legacy.top = 'invalid' THEN 'invalid' ELSE 'valid' END,
  "predicted_category" = CASE WHEN legacy.top = 'question' THEN 'question' END
FROM (
  SELECT inner_c."id", (
      SELECT score->>'label'
      FROM jsonb_array_elements(inner_c."ai_scores") AS score
      WHERE score->>'label' IN ('valid', 'question', 'invalid')
      ORDER BY (score->>'score')::double precision DESC
      LIMIT 1
    ) AS top
  FROM "comments" AS inner_c
  WHERE jsonb_typeof(inner_c."ai_scores") = 'array'
) AS legacy
WHERE c."id" = legacy."id" AND c."predicted_label" IS NULL AND legacy.top IS NOT NULL;

-- Comments blocked by a rule are invalid without a category
UPDATE "comments"
SET "predicted_label" = 'invalid'
WHERE "ai_scores" IS NULL AND "moderated_at" IS NOT NULL AND "reason" IS NOT NULL;
