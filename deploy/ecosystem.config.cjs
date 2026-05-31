module.exports = {
  apps: [
    {
      name: "ielts-prep",
      cwd: "/var/www/ielts-prep",
      script: "node_modules/next/dist/bin/next",
      args: "start -p 3002",
      env: {
        NODE_ENV: "production",
        PORT: "3002",
      },
      instances: 1,
      autorestart: true,
      max_memory_restart: "512M",
    },
  ],
};
