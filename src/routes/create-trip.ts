import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import nodemailer from "nodemailer";
import z from "zod";
import { db } from "../database";
import { participantTable, tripTable } from "../database/schema";
import { env } from "../env";
import { dayjs } from "../lib/dayjs";
import { getMailClient } from "../lib/mail";

export async function createTrip(app: FastifyInstance) {
	app.withTypeProvider<ZodTypeProvider>().post(
		"/trips",
		{
			schema: {
				body: z.object({
					destination: z.string().min(2),
					startsAt: z.coerce.date(),
					endsAt: z.coerce.date(),
					ownerName: z.string().min(3),
					ownerEmail: z.email(),
					emailsToInvite: z.array(z.email()),
				}),
			},
		},
		async (request, _) => {
			const {
				destination,
				startsAt,
				endsAt,
				ownerName,
				ownerEmail,
				emailsToInvite,
			} = request.body;

			if (dayjs(startsAt).isBefore(new Date())) {
				throw new Error("Invalid trip start date.");
			}
			if (dayjs(endsAt).isBefore(dayjs(startsAt))) {
				throw new Error("Invalid trip end date.");
			}

			const id = await db.transaction(async (tx) => {
				const [{ id }] = await tx
					.insert(tripTable)
					.values({
						destination,
						startsAt,
						endsAt,
					})
					.returning({ id: tripTable.id });

				await tx.insert(participantTable).values([
					{
						name: ownerName,
						email: ownerEmail,
						isConfirmed: true,
						isOwner: true,
						tripId: id,
					},
					...emailsToInvite.map((email) => ({
						email,
						tripId: id,
					})),
				]);

				return id;
			});

			const formattedStartDate = dayjs(startsAt).format("LL");
			const formattedEndDate = dayjs(endsAt).format("LL");
			const confirmationLink = `${env.API_BASE_URL}/trips/${id}/confirm`;

			const mail = await getMailClient();
			const message = await mail.sendMail({
				from: {
					name: "Journey App",
					address: "noreply@journeyapp.com",
				},
				to: {
					name: ownerName,
					address: ownerEmail,
				},
				subject: `Confirme sua viagem para ${destination} em ${formattedStartDate}`,
				html: `
        <div style="font-family: sans-serif; font-size: 16px; line-height: 1.6;">
          <p>Você solicitou a criação de uma viagem para <strong>${destination}</strong> nas datas de <strong>${formattedStartDate}</strong> até <strong>${formattedEndDate}</strong>.</p>
          <p></p>
          <p>Para confirmar sua viagem, clique no link abaixo:</p>
          <p></p>
          <p>
            <a href="${confirmationLink}">Confirmar viagem</a>
          </p>
          <p></p>
          <p>Caso você não saiba do que se trata esse e-mail, apenas ignore esse e-mail.</p>
        </div>
      `.trim(),
			});

			console.log(nodemailer.getTestMessageUrl(message));

			return { data: id };
		},
	);
}
