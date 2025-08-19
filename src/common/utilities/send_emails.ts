// src/common/services/email.service.ts
import { Injectable } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class EmailService {
  private transporter;

  constructor(private readonly configService: ConfigService) {
    this.transporter = nodemailer.createTransport({
      service: 'gmail', // Use the service name for predefined services
      auth: {
        user: this.configService.get<string>('EMAIL_USER'), // Email address
        pass: this.configService.get<string>('EMAIL_PASS'), // Email password or app password
      },
      // Uncomment the following settings if not using predefined services
      host: 'smtp.gmail.com', // SMTP server host
      port: 587, // SMTP server port (use 465 for SSL)
      secure: false, // true for 465, false for other ports
    });
  }

  async sendEmail(to: string, subject: string, text: string) {
    const mailOptions = {
      from: this.configService.get<string>('EMAIL_USER'),
      to,
      subject,
      text,
    };
    console.log(mailOptions, ' this is the mail data');

    return this.transporter.sendMail(mailOptions);
  }

  async sendRdierEmail(
    to: string,
    subject: string,
    body: string,
    isHtml = false,
  ) {
    const mailOptions = {
      from: this.configService.get<string>('EMAIL_USER'),
      to,
      subject,
      [isHtml ? 'html' : 'text']: body,
    };

    // console.log(mailOptions, ' this is the mail data');
    return this.transporter.sendMail(mailOptions);
  }

  async sendMailAccountBlockSuspended({
    to,
    subject,
    body,
    isHtml = false,
  }: {
    to: string;
    subject: string;
    body: string;
    isHtml?: boolean;
  }): Promise<any> {
    const mailOptions = {
      from: this.configService.get<string>('EMAIL_USER'),
      to,
      subject,
      [isHtml ? 'html' : 'text']: body,
    };

    try {
      return await this.transporter.sendMail(mailOptions);
    } catch (error) {
      console.error('Failed to send rider email:', error);
      throw new Error('Email sending failed');
    }
  }

  async sendMailToUser({
    to,
    subject,
    body,
    isHtml = false,
  }: {
    to: string;
    subject: string;
    body: string;
    isHtml?: boolean;
  }): Promise<any> {
    const mailOptions = {
      from: this.configService.get<string>('EMAIL_USER'),
      to,
      subject,
      [isHtml ? 'html' : 'text']: body,
    };

    try {
      return await this.transporter.sendMail(mailOptions);
    } catch (error) {
      console.error('Failed to send rider email:', error);
      throw new Error('Email sending failed');
    }
  }

  // ===========================
  // Send email with PDF attachment
  // ===========================
  async sendRdierEmailWithAttachment({
    to,
    subject,
    body,
    attachment,
    filename,
    isHtml = false,
  }: {
    to: string;
    subject: string;
    body: string;
    attachment: Buffer;
    filename: string;
    isHtml?: boolean;
  }) {
    const mailOptions = {
      from: this.configService.get<string>('EMAIL_USER'),
      to,
      subject,
      [isHtml ? 'html' : 'text']: body,
      attachments: [
        {
          filename,
          content: attachment,
        },
      ],
    };

    return this.transporter.sendMail(mailOptions);
  }
}
