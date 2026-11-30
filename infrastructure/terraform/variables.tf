# ==============================================================================
# PasaHero Terraform Variables
# ==============================================================================

variable "aws_region" {
  type        = string
  description = "Target AWS deployment region"
  default     = "ap-southeast-1"
}

variable "environment" {
  type        = string
  description = "Target operational environment (staging, production)"
  default     = "production"
}

variable "project_name" {
  type        = string
  description = "Resource prefix identifier"
  default     = "pasahero"
}

variable "db_instance_class" {
  type        = string
  description = "RDS instance size"
  default     = "db.t4g.medium"
}

variable "db_username" {
  type        = string
  description = "PostgreSQL master username"
  default     = "pasahero_admin"
}

variable "db_password" {
  type        = string
  description = "PostgreSQL master password"
  sensitive   = true
}

variable "redis_node_type" {
  type        = string
  description = "ElastiCache Redis node type"
  default     = "cache.t4g.micro"
}

variable "domain_name" {
  type        = string
  description = "Primary registered domain name"
  default     = "pasahero.ph"
}
