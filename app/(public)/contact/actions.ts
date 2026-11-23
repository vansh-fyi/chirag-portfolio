'use server';

import { deliverContact } from '@/lib/contact-email';

export async function sendContact(form: FormData) {
  return deliverContact(form);
}
