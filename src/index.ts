import "dotenv/config";
import { app } from "./app";
import { env } from "./config/env";

app.listen(env.PORT, () => {
  console.log(`SATCCO API ouvindo em http://localhost:${env.PORT}`);
  console.log(`Documentação: http://localhost:${env.PORT}/docs`);
});
