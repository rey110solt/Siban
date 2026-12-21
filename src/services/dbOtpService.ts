import 'dotenv/config';
import sql from 'mssql';
import { Client as PgClient } from 'pg';

const dbConfig = {
  type: process.env.DB_TYPE || 'mssql', // 'mssql' یا 'postgres'
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT) || 1433,
  user: process.env.DB_USER || 'sa',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || '',
};

/**
 * کوئری اجرای خواندن OTP از دیتابیس
 * نکته: نام جدول و ستون‌ها را متناسب با اسکیما/طراحی جدول دیتابیس خودت تنظیم کن.
 */
async function queryLatestOtp(mobile: string): Promise<string | null> {
  if (dbConfig.type === 'mssql') {
    const pool = await sql.connect({
      user: dbConfig.user,
      password: dbConfig.password,
      server: dbConfig.host,
      port: dbConfig.port,
      database: dbConfig.database,
      options: {
        encrypt: false, // برای محیط لوکال و داکر معمولا false است
        trustServerCertificate: true,
      },
    });

    try {
      // فرض: جدولی به نام OtpCodes با ستون‌های Mobile, Code, CreatedAt
      const result = await pool
        .request()
        .input('mobile', sql.VarChar, mobile)
        .query(`
          SELECT TOP 1 Code 
          FROM OtpCodes 
          WHERE Mobile = @mobile 
          ORDER BY CreatedAt DESC
        `);

      if (result.recordset.length > 0) {
        return String(result.recordset[0].Code);
      }
      return null;
    } finally {
      await pool.close();
    }
  } else {
    // پیاده‌سازی برای PostgreSQL
    const client = new PgClient({
      host: dbConfig.host,
      port: dbConfig.port,
      user: dbConfig.user,
      password: dbConfig.password,
      database: dbConfig.database,
    });

    await client.connect();
    try {
      const result = await client.query(
        `SELECT code FROM otp_codes WHERE mobile = $1 ORDER BY created_at DESC LIMIT 1`,
        [mobile]
      );

      if (result.rows.length > 0) {
        return String(result.rows[0].code);
      }
      return null;
    } finally {
      await client.end();
    }
  }
}

/**
 * پولینگ دیتابیس تا زمان درج کد OTP توسط بک‌اند
 * @param mobile شماره موبایل
 * @param timeoutMs حداکثر زمان انتظار (پیش‌فرض ۱۵ ثانیه)
 * @param intervalMs فاصله بین تلاش‌ها (پیش‌فرض ۱ ثانیه)
 */
export async function getOtpFromDatabase(
  mobile: string,
  timeoutMs = 15_000,
  intervalMs = 1_000
): Promise<string> {
  const startTime = Date.now();
  console.log(`🔍 Polling database for OTP belonging to: ${mobile}...`);

  while (Date.now() - startTime < timeoutMs) {
    try {
      const otp = await queryLatestOtp(mobile);
      if (otp) {
        console.log(`🔑 OTP found in DB: ${otp}`);
        return otp;
      }
    } catch (err) {
      console.warn('⚠️ DB query attempt failed, retrying...', err instanceof Error ? err.message : err);
    }

    // وقفه تا تلاش بعدی
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }

  throw new Error(`❌ Timed out waiting for OTP from DB for mobile ${mobile} after ${timeoutMs}ms.`);
}
