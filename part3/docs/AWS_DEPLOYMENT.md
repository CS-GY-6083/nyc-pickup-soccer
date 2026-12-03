# AWS deployment

This guide deploys the React client and Express API as one container on Amazon ECS Express Mode. The application keeps one origin for pages and `/api/*`, so the existing session cookies and same-origin request checks continue to work.

The first deployment can keep the existing Neon PostgreSQL database. Moving the database to Amazon RDS is a separate, optional step after the AWS application is healthy.

## What is already prepared

- `Dockerfile` builds `client/dist`, installs only production server dependencies, and runs Express as a non-root user on port 8080.
- `.dockerignore` keeps credentials, database backups, tests, and non-runtime files out of the container build context.
- `.github/workflows/deploy-aws.yml` builds on every relevant push to `main`, pushes two image tags to Amazon ECR, and creates or updates an ECS Express Mode service.
- `/api/health` checks that both the application and PostgreSQL database are reachable.

AWS App Runner is closed to new AWS customers. ECS Express Mode is the current AWS-managed replacement and is the target of this configuration.

## 1. Test the container locally

From the repository root:

```powershell
docker build -t nyc-pickup-soccer:local .\part3
docker run --rm -p 8080:8080 `
  -e APP_DATABASE_URL='<pooled PostgreSQL URL>' `
  -e SESSION_SECRET='<long random value>' `
  nyc-pickup-soccer:local
```

Open `http://localhost:8080` and `http://localhost:8080/api/health`.

Do not put either secret in the Dockerfile, Git history, GitHub repository variables, or a command that will be shared or screenshotted.

## 2. Choose the AWS Region

Use one Region for ECR, ECS, Secrets Manager, and later RDS. `us-east-1` is a reasonable default if the existing database and most users are on the US East Coast.

Make sure the AWS account has a default VPC and default subnets in that Region. ECS Express Mode uses them unless custom networking is supplied.

## 3. Create the ECR repository

In **Amazon ECR -> Private registry -> Repositories**, create:

```text
nyc-pickup-soccer
```

Enable scan-on-push and AES-256 encryption. Record the repository name for the GitHub variable `ECR_REPOSITORY`.

AWS CLI equivalent:

```powershell
aws ecr create-repository `
  --repository-name nyc-pickup-soccer `
  --region us-east-1 `
  --image-scanning-configuration scanOnPush=true `
  --encryption-configuration encryptionType=AES256
```

## 4. Store runtime secrets

In **AWS Secrets Manager**, create two secrets as plain-text secret values:

1. `nyc-pickup-soccer/app-database-url`
   - Use the pooled, restricted PostgreSQL connection URL.
   - For the initial deployment, this can be the existing Neon `soccer_web` connection URL.
2. `nyc-pickup-soccer/session-secret`
   - Generate a new random value of at least 32 bytes.

Example secret generation in PowerShell:

```powershell
$bytes = New-Object byte[] 48
[Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
[Convert]::ToBase64String($bytes)
```

Record the complete ARN for each secret. The values remain in AWS and are injected into the ECS task at runtime.

## 5. Create the ECS roles

Create these two IAM roles. The ECS console can create them while configuring an Express Mode service, or they can be created in IAM.

### Task execution role

Name:

```text
ecsTaskExecutionRole
```

Trust principal: `ecs-tasks.amazonaws.com`.

Attach the AWS-managed policy:

```text
service-role/AmazonECSTaskExecutionRolePolicy
```

Also grant `secretsmanager:GetSecretValue` for the two secret ARNs created above. Record the role ARN as `ECS_EXECUTION_ROLE_ARN`.

### ECS infrastructure role

Name:

```text
ecsInfrastructureRoleForExpressServices
```

Trust principal: `ecs.amazonaws.com`.

Attach the AWS-managed policy:

```text
service-role/AmazonECSInfrastructureRoleforExpressGatewayServices
```

Record the role ARN as `ECS_INFRASTRUCTURE_ROLE_ARN`.

## 6. Allow GitHub Actions to deploy

Use GitHub OpenID Connect instead of AWS access keys.

1. In IAM, add the identity provider `https://token.actions.githubusercontent.com` with audience `sts.amazonaws.com` if the AWS account does not already have it.
2. Create a role named `github-actions-ecs-role` that trusts that provider.
3. Restrict its trust condition to this repository and the `main` branch. This repository was created after GitHub's July 15, 2026 OIDC claim change, so its numeric organization and repository IDs are part of the subject:

```text
repo:CS-GY-6083@344495903/nyc-pickup-soccer@1459218897:ref:refs/heads/main
```

Use this trust policy, replacing `<AWS_ACCOUNT_ID>` with the 12-digit AWS account number:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Federated": "arn:aws:iam::<AWS_ACCOUNT_ID>:oidc-provider/token.actions.githubusercontent.com"
      },
      "Action": "sts:AssumeRoleWithWebIdentity",
      "Condition": {
        "StringEquals": {
          "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
          "token.actions.githubusercontent.com:sub": "repo:CS-GY-6083@344495903/nyc-pickup-soccer@1459218897:ref:refs/heads/main"
        }
      }
    }
  ]
}
```

4. Give the role permission to push images to the one ECR repository and these ECS actions:

```text
ecs:CreateCluster
ecs:RegisterTaskDefinition
ecs:CreateExpressGatewayService
ecs:UpdateExpressGatewayService
ecs:DescribeExpressGatewayService
ecs:DescribeClusters
ecs:DescribeServices
ecs:ListServiceDeployments
ecs:DescribeServiceDeployments
ecs:TagResource
ecs:UntagResource
iam:PassRole
```

Restrict `iam:PassRole` to the execution and infrastructure roles above. Record the deployment role ARN as `AWS_DEPLOY_ROLE_ARN`.

The deployment role also needs:

```text
ecr:GetAuthorizationToken
ecr:BatchCheckLayerAvailability
ecr:GetDownloadUrlForLayer
ecr:BatchGetImage
ecr:InitiateLayerUpload
ecr:UploadLayerPart
ecr:CompleteLayerUpload
ecr:PutImage
```

Restrict all ECR actions except `ecr:GetAuthorizationToken` to the `nyc-pickup-soccer` repository ARN.

## 7. Configure GitHub repository variables

In GitHub, open **Settings -> Secrets and variables -> Actions -> Variables** and create:

| Variable | Example |
|---|---|
| `AWS_REGION` | `us-east-1` |
| `AWS_DEPLOY_ROLE_ARN` | ARN of `github-actions-ecs-role` |
| `ECR_REPOSITORY` | `nyc-pickup-soccer` |
| `ECS_SERVICE` | `nyc-pickup-soccer` |
| `ECS_CLUSTER` | `default` |
| `ECS_EXECUTION_ROLE_ARN` | ARN of `ecsTaskExecutionRole` |
| `ECS_INFRASTRUCTURE_ROLE_ARN` | ARN of `ecsInfrastructureRoleForExpressServices` |
| `APP_DATABASE_URL_SECRET_ARN` | ARN of the database URL secret |
| `SESSION_SECRET_ARN` | ARN of the session secret |

The ARN values identify AWS resources but do not contain the secret values themselves.

## 8. Deploy

After the variables and roles are configured, merge the AWS deployment files into `main`, or open **Actions -> Deploy to AWS ECS Express Mode -> Run workflow**.

The workflow will:

1. authenticate to AWS through OIDC;
2. build `part3/Dockerfile`;
3. push the commit SHA and `latest` tags to ECR;
4. create or update the ECS Express Mode service;
5. wait for the deployment to stabilize; and
6. print the AWS endpoint in the GitHub Actions job summary.

Every later change to application runtime files on `main` will automatically repeat this deployment.

## 9. Verify the deployment

Check the endpoint printed by GitHub Actions:

```text
GET /api/health -> {"ok":true,"database":"up"}
```

Then run the smoke-test sequence in `docs/DEMO.md` for logged-out, player, organizer, and administrator workflows. At minimum verify login, logout, U5, U6, O6, A5, and that an unauthorized role receives a refusal.

CloudWatch Logs contains the Express request logs and startup errors. If the service is unhealthy, check:

- the container is listening on port 8080;
- the secret ARNs are correct;
- the execution role may read both secrets;
- the Neon connection string is pooled and accepts connections from AWS; and
- `/api/health` returns HTTP 200.

## 10. Optional: move PostgreSQL to Amazon RDS

Do this only after the ECS deployment works with Neon.

1. Create an RDS PostgreSQL instance in the same Region and VPC.
2. Allow port 5432 from the ECS service security group, not from the whole internet.
3. Generate the final source backup with `db/backup.sh`.
4. Restore it into RDS and run `db/roles.sql` to recreate the restricted roles.
5. Create the `soccer_web` login with `db/create_app_login.sh`.
6. Replace the database URL secret with the RDS pooled/proxied connection URL.
7. Redeploy and repeat the full smoke test.

Changing a Secrets Manager value does not change an already-running container's environment. Trigger a new ECS deployment after changing the database URL.

## Costs and cleanup

ECS tasks, the Application Load Balancer created by Express Mode, ECR storage, Secrets Manager, data transfer, and RDS incur AWS charges. Configure an AWS Budget before deployment. Delete the ECS service, ECR images, secrets, and RDS instance when they are no longer needed.
