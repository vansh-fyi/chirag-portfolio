'use server';

import { headers } from 'next/headers';
import { deliverContact } from '@/lib/contact-email';

export async function sendContact(form: FormData) {
  return deliverContact(form, (await headers()).get('origin'));
}
