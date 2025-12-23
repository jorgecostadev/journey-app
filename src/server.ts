import "dotenv/config";

import cors from "@fastify/cors";
import fastify from "fastify";
import {
	serializerCompiler,
	validatorCompiler,
} from "fastify-type-provider-zod";
import { env } from "./env";
import { confirmTrip } from "./routes/confirm-trip";
import { createTrip } from "./routes/create-trip";

const app = fastify({ logger: true });
app.register(cors, {
	origin: "*", // TODO: Restrict this in production
});

app.setValidatorCompiler(validatorCompiler);
app.setSerializerCompiler(serializerCompiler);

app.register(createTrip);
app.register(confirmTrip);

app.listen({ port: env.SERVER_PORT }).then(() => {
	console.log(`Server is running on port ${env.SERVER_PORT}`);
});
