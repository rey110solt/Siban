import fs from 'node:fs';
import path from 'node:path';
import type { Page } from '@playwright/test';
import {
  askUserChoiceModal,
  askUserModal,
} from './prompt';

export type PhoneBookContact = {
  id: string;
  name: string;
  mobile: string;
  createdAt: string;
  updatedAt: string;
};

const phoneBookPath = path.resolve(
  process.cwd(),
  'test-data',
  'phone-book.json',
);

function normalizeDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (digit) =>
      String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)),
    )
    .replace(/[٠-٩]/g, (digit) =>
      String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)),
    );
}

function normalizeMobile(value: string): string {
  let mobile = normalizeDigits(value).replace(/\D/g, '');

  // پشتیبانی از فرمت +989xxxxxxxxx
  if (mobile.startsWith('98') && mobile.length === 12) {
    mobile = `0${mobile.slice(2)}`;
  }

  return mobile;
}

function isValidMobile(mobile: string): boolean {
  return /^09\d{9}$/.test(mobile);
}

function ensurePhoneBookExists(): void {
  const directory = path.dirname(phoneBookPath);

  if (!fs.existsSync(directory)) {
    fs.mkdirSync(directory, { recursive: true });
  }

  if (!fs.existsSync(phoneBookPath)) {
    fs.writeFileSync(phoneBookPath, '[]', 'utf8');
  }
}

function readPhoneBook(): PhoneBookContact[] {
  ensurePhoneBookExists();

  try {
    const content = fs.readFileSync(phoneBookPath, 'utf8');
    const contacts = JSON.parse(content);

    if (!Array.isArray(contacts)) {
      return [];
    }

    return contacts;
  } catch {
    return [];
  }
}

function writePhoneBook(contacts: PhoneBookContact[]): void {
  ensurePhoneBookExists();

  fs.writeFileSync(
    phoneBookPath,
    JSON.stringify(contacts, null, 2),
    'utf8',
  );
}

function createContactId(): string {
  return `${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

export function saveContact(
  name: string,
  mobileInput: string,
): PhoneBookContact {
  const trimmedName = name.trim();
  const mobile = normalizeMobile(mobileInput);

  if (!trimmedName) {
    throw new Error('Contact name cannot be empty.');
  }

  if (!isValidMobile(mobile)) {
    throw new Error(
      'Invalid Iranian mobile number. Expected format: 09xxxxxxxxx',
    );
  }

  const contacts = readPhoneBook();
  const existingContact = contacts.find(
    (contact) => contact.mobile === mobile,
  );

  const now = new Date().toISOString();

  if (existingContact) {
    existingContact.name = trimmedName;
    existingContact.updatedAt = now;
    writePhoneBook(contacts);
    return existingContact;
  }

  const newContact: PhoneBookContact = {
    id: createContactId(),
    name: trimmedName,
    mobile,
    createdAt: now,
    updatedAt: now,
  };

  contacts.push(newContact);
  writePhoneBook(contacts);

  return newContact;
}

export function getContacts(): PhoneBookContact[] {
  return readPhoneBook().sort((a, b) =>
    a.name.localeCompare(b.name, 'fa'),
  );
}

function maskMobile(mobile: string): string {
  return `${mobile.slice(0, 4)}***${mobile.slice(-3)}`;
}

export async function chooseMobileFromPhoneBook(
  page: Page,
): Promise<string> {
  const contacts = getContacts();

  const initialOptions = [
    {
      label: '➕ ورود شماره جدید',
      value: 'new',
    },
  ];

  if (contacts.length > 0) {
    initialOptions.push({
      label: '📒 انتخاب از دفترچه تلفن',
      value: 'saved',
    });
  }

  const action = await askUserChoiceModal(
    page,
    'Phone Number',
    initialOptions,
  );

  if (action === 'saved') {
    const contactOptions = contacts.map((contact) => ({
      label: `${contact.name} - ${maskMobile(contact.mobile)}`,
      value: contact.id,
    }));

    contactOptions.push({
      label: '⬅️ بازگشت و ورود شماره جدید',
      value: 'new',
    });

    const selectedContactId = await askUserChoiceModal(
      page,
      'Select Contact',
      contactOptions,
    );

    if (selectedContactId !== 'new') {
      const selectedContact = contacts.find(
        (contact) => contact.id === selectedContactId,
      );

      if (!selectedContact) {
        throw new Error('Selected contact was not found.');
      }

      console.log(
        `📒 Selected contact: ${selectedContact.name}`,
      );

      return selectedContact.mobile;
    }
  }

  const name = await askUserModal(
    page,
    'Save Contact Name',
    'مثلاً حساب اصلی',
  );

  const mobile = await askUserModal(
    page,
    'Enter Mobile Number',
    '09xxxxxxxxx',
  );

  const savedContact = saveContact(name, mobile);

  console.log(
    `💾 Contact saved: ${savedContact.name} - ${savedContact.mobile}`,
  );

  return savedContact.mobile;
}
