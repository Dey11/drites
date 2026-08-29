import { headers } from "next/headers";

import type { UserJSON, WebhookEvent } from "@clerk/nextjs/server";
import { Webhook } from "svix";

import { prisma } from "@/lib/prisma";

function getPrimaryEmail(data: UserJSON) {
  const primaryEmail = data.email_addresses.find(
    (email) => email.id === data.primary_email_address_id
  );

  return primaryEmail?.email_address ?? data.email_addresses[0]?.email_address;
}

export async function POST(request: Request) {
  const signingSecret = process.env.SIGNING_SECRET;

  if (!signingSecret) {
    return new Response("Webhook signing secret is not configured", {
      status: 500,
    });
  }

  const headerPayload = await headers();
  const svixId = headerPayload.get("svix-id");
  const svixTimestamp = headerPayload.get("svix-timestamp");
  const svixSignature = headerPayload.get("svix-signature");

  if (!svixId || !svixTimestamp || !svixSignature) {
    return new Response("Missing Svix headers", { status: 400 });
  }

  let event: WebhookEvent;

  try {
    event = new Webhook(signingSecret).verify(await request.text(), {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    }) as WebhookEvent;
  } catch {
    return new Response("Invalid webhook signature", { status: 400 });
  }

  if (event.type === "user.deleted") {
    if (event.data.id) {
      await prisma.user.deleteMany({ where: { id: event.data.id } });
    }

    return new Response("Webhook received");
  }

  if (event.type === "user.created" || event.type === "user.updated") {
    const email = getPrimaryEmail(event.data);

    if (!email) {
      return new Response("Clerk user has no email address", { status: 422 });
    }

    const name =
      [event.data.first_name, event.data.last_name].filter(Boolean).join(" ") ||
      null;

    await prisma.user.upsert({
      where: { id: event.data.id },
      create: {
        id: event.data.id,
        email,
        name,
        username: event.data.username,
        createdAt: new Date(event.data.created_at),
      },
      update: {
        email,
        name,
        username: event.data.username,
      },
    });
  }

  return new Response("Webhook received");
}
