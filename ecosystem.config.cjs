module.exports = {
  apps: [
    {
      name: 'tempora',
      script: 'dist/main.js',
      cwd: __dirname,
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_memory_restart: '512M',
      env: {
        NODE_ENV: 'production',
        PORT: 4100,
      },
      error_file: './logs/tempora-error.log',
      out_file: './logs/tempora-out.log',
      time: true,
    },
  ],
};
