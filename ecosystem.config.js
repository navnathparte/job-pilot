module.exports = {
  apps: [
    {
      name: "job-pilot-api",
      script: "dist/server.js",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      max_memory_restart: "500M",
      env: { NODE_ENV: "production" },
    },
    {
      name: "job-pilot-worker",
      script: "dist/workers/worker.js",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      max_memory_restart: "750M",
      env: { NODE_ENV: "production" },
    },
  ],
};
