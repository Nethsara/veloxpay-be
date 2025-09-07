import 'tsconfig-paths/register';
import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from '../src/app.module';
import * as fs from 'fs';
import * as path from 'path';

async function exportApiSpec() {
  try {
    // Create the NestJS application
    const app = await NestFactory.create(AppModule, { logger: false });

    // Configure Swagger/OpenAPI
    const config = new DocumentBuilder()
      .setTitle('VeloxPay API')
      .setDescription('Decentralized Remittance Platform API')
      .setVersion('1.0')
      .addBearerAuth(
        {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          name: 'JWT',
          description: 'Enter JWT token',
          in: 'header',
        },
        'JWT-auth',
      )
      .addTag('Auth', 'Authentication endpoints')
      .addTag('Users', 'User management')
      .addTag('KYC', 'Know Your Customer verification')
      .addTag('Wallets', 'Solana wallet management')
      .addTag('Transfers', 'USDC transfer operations')
      .addTag('Admin', 'Administrative functions')
      .addTag('Webhooks', 'Webhook endpoints')
      .addTag('Health', 'Health check endpoints')
      .build();

    // Generate the OpenAPI document
    const document = SwaggerModule.createDocument(app, config);

    // Create output directory if it doesn't exist
    const outputDir = path.join(__dirname, '..', 'api-specs');
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    // Export as JSON
    const jsonPath = path.join(outputDir, 'veloxpay-api-spec.json');
    fs.writeFileSync(jsonPath, JSON.stringify(document, null, 2));

    // Export as YAML (optional)
    const yaml = require('js-yaml');
    const yamlPath = path.join(outputDir, 'veloxpay-api-spec.yaml');
    fs.writeFileSync(yamlPath, yaml.dump(document, { indent: 2 }));

    console.log('✅ API specification exported successfully!');
    console.log(`📄 JSON: ${jsonPath}`);
    console.log(`📄 YAML: ${yamlPath}`);

    // Close the application
    await app.close();
  } catch (error) {
    console.error('❌ Error exporting API specification:', error);
    process.exit(1);
  }
}

// Run the export
exportApiSpec();
