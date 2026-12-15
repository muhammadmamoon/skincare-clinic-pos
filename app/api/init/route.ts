import { NextResponse } from 'next/server';
import { exec } from 'child_process';
import path from 'path';
import fs from 'fs';

export async function POST() {
  try {
    const backupDir = path.join(process.cwd(), 'backups');
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }

    const todayStr = new Date().toISOString().split('T')[0]; // Format: YYYY-MM-DD
    const backupFileName = `backup_${todayStr}.sql`;
    const backupFilePath = path.join(backupDir, backupFileName);

    if (fs.existsSync(backupFilePath)) {
      return NextResponse.json({ message: 'Backup already generated for today.' }, { status: 200 });
    }

    const dbUser = process.env.DB_USER || 'root';
    const dbPassword = process.env.DB_PASSWORD ? `-p${process.env.DB_PASSWORD}` : '';
    const dbName = process.env.DB_NAME || 'skincare_clinic_db';

    // Build the native shell command execution sequence
    const command = `mysqldump -u ${dbUser} ${dbPassword} ${dbName} > "${backupFilePath}"`;

    await new Promise((resolve, reject) => {
      exec(command, (error, stdout, stderr) => {
        if (error) {
          console.error(`Backup execution error: ${stderr}`);
          reject(error);
        } else {
          resolve(stdout);
        }
      });
    });

    return NextResponse.json({ message: `Backup executed successfully: ${backupFileName}` }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ error: 'System backup engine failed', details: err.message }, { status: 500 });
  }
}