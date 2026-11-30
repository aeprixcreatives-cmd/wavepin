# ==============================================================================
# PasaHero Terraform Outputs
# ==============================================================================

output "alb_dns_name" {
  description = "DNS address of the public Application Load Balancer"
  value       = aws_lb.main.dns_name
}

output "api_endpoint_url" {
  description = "Direct URL for the Backend REST and WebSocket API"
  value       = "http://${aws_lb.main.dns_name}/api/v1"
}

output "web_dashboard_url" {
  description = "Public URL for the Web Operator Dashboard"
  value       = "http://${aws_lb.main.dns_name}"
}

output "rds_endpoint" {
  description = "PostgreSQL connection endpoint"
  value       = aws_db_instance.postgres.endpoint
  sensitive   = true
}

output "redis_endpoint" {
  description = "ElastiCache Redis endpoint address"
  value       = aws_elasticache_cluster.redis.cache_nodes[0].address
}

output "s3_snapshots_bucket" {
  description = "S3 Bucket ID for CV snapshot evidence"
  value       = aws_s3_bucket.snapshots.id
}

output "ecs_cluster_name" {
  description = "Name of the provisioned ECS cluster"
  value       = aws_ecs_cluster.main.name
}
