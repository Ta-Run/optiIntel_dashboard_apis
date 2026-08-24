# Validation Service (Phase 5)

Consumes `FILE_UPLOADED` from SQS, validates file format/structure, publishes `FILE_VALIDATED` or `FILE_VALIDATION_FAILED`.
