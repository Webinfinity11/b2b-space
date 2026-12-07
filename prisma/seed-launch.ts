/**
 * The seven launch companies with logo, one offer, an owner login each, and sample negotiations.
 * Run on a freshly seeded database: npx tsx prisma/seed-launch.ts
 * Logins are written to storage/launch/logins.txt (not in git).
 */
import "dotenv/config";
import { randomBytes } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { DEFAULT_PERMISSIONS } from "../src/lib/permissions";

// Sample negotiations are invented: a live database needs an explicit ALLOW_LIVE=1 (used once, 2026-12-07, at the owner's request).
if (process.env.ALLOW_LIVE !== "1" && !/@(127.0.0.1|localhost)[:/]/.test(process.env.DATABASE_URL ?? "")) throw new Error("seed-launch needs ALLOW_LIVE=1 outside a local database");

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL, max: 1 }) });

// login | name | industry | offer category | offer title | offer text | cover tile
const COMPANIES = [
  ["infinity", "Infinity Solutions", "მედია და მარკეტინგი", null, "ციფრული მარკეტინგი და ვებ-გადაწყვეტილებები", "მარკეტინგული სტრატეგია, სოციალური მედია, რეკლამა და ვებსაიტების შექმნა კომპანიებისთვის.", 2],
  ["gpi", "GPI Holding", "დაზღვევა", "დაზღვევა", "კორპორაციული დაზღვევა", "ჯანმრთელობის, ქონებისა და ავტო დაზღვევა კომპანიებისა და მათი თანამშრომლებისთვის.", 1],
  ["gulf", "Gulf", "საწვავი და ენერგია", "საწვავი", "კორპორაციული საწვავი", "საწვავის კორპორაციული მომსახურება ავტოპარკის მქონე კომპანიებისთვის.", 5],
  ["gorgia", "Gorgia", "სამშენებლო მასალები", null, "სამშენებლო და სარემონტო მასალები", "მასალები და ინვენტარი ოფისის, საწყობისა და ობიექტების მოსაწყობად.", 7],
  ["stepit", "STEP IT Academy", "განათლება", "HR", "IT სწავლება თანამშრომლებისთვის", "კორპორაციული კურსები ციფრული უნარების გასაძლიერებლად.", 3],
  ["geosafety", "ჯეოსეიფთი", "შრომის უსაფრთხოება", null, "შრომის უსაფრთხოების მომსახურება", "რისკების შეფასება, ტრენინგები და უსაფრთხოების დოკუმენტაცია.", 4],
  ["amboli", "Amboli", "ავტომობილები", "ავტო", "ავტოპარკის მომსახურება", "საბურავები, აკუმულატორები, ზეთები და სერვისი კომპანიის ავტომობილებისთვის.", 6],
] as const;

// buyer | seller (offer owner) | stage | amount | messages as [from, text], oldest first
const DEALS = [
  ["gpi", "infinity", "NEGOTIATION", 4500, [["gpi", "გამარჯობა, გვაინტერესებს ციფრული კამპანია ახალი სადაზღვევო პაკეტისთვის."], ["infinity", "გამარჯობა! სიამოვნებით. ხვალ გამოგიგზავნით კამპანიის გეგმას."]]],
  ["gorgia", "infinity", "OFFER", 6000, [["gorgia", "ონლაინ რეკლამის შეთავაზებას ვეძებთ სეზონისთვის."], ["infinity", "მოვამზადეთ ორი ვარიანტი, დღესვე გამოგიგზავნით."]]],
  ["infinity", "gulf", "MEETING", 3200, [["infinity", "გვჭირდება საწვავის კორპორაციული ბარათები ჩვენი გუნდისთვის."], ["gulf", "შევხვდეთ ოთხშაბათს და პირობებს დეტალურად გაგაცნობთ."]]],
  ["infinity", "gpi", "NEGOTIATION", 5400, [["infinity", "თანამშრომლების ჯანმრთელობის დაზღვევა გვაინტერესებს."], ["gpi", "რამდენი თანამშრომელია? პაკეტს თქვენზე მოვარგებთ."]]],
  ["amboli", "geosafety", "INTEREST", null, [["amboli", "სერვის-ცენტრისთვის უსაფრთხოების შეფასება გვჭირდება."], ["geosafety", "გასაგებია, შეგვიძლია ობიექტზე მოსვლა მომავალ კვირას."]]],
  ["geosafety", "stepit", "OFFER", 1800, [["geosafety", "ჩვენი გუნდისთვის Excel-ის კურსს ვეძებთ."], ["stepit", "გვაქვს კორპორაციული ჯგუფი, პროგრამას გამოგიგზავნით."]]],
  ["gulf", "amboli", "NEGOTIATION", 7600, [["gulf", "ავტოპარკისთვის საბურავების მიწოდება გვაინტერესებს."], ["amboli", "მოგვწერეთ ზომები და რაოდენობა, ფასს დღესვე დაგითვლით."]]],
  ["stepit", "gorgia", "INTEREST", 2400, [["stepit", "ახალი საკლასო ოთახის რემონტისთვის მასალები გვჭირდება."], ["gorgia", "სიამოვნებით, გამოგვიგზავნეთ ჩამონათვალი."]]],
] as const;

async function main() {
  if (await db.company.count()) throw new Error("database already has companies");
  const cats = await db.category.findMany({ select: { id: true, name: true, kind: true } });
  const catId = (name: string | null, kind: "OFFER" | "INDUSTRY") => cats.find((c) => c.name === name && c.kind === kind)?.id ?? null;

  const made: Record<string, { userId: string; companyId: string; offerId: string; title: string }> = {};
  const logins: string[] = [];
  for (const [i, [login, name, industry, offerCategory, title, text, tile]] of COMPANIES.entries()) {
    const password = randomBytes(9).toString("base64url") + "7a";
    const user = await db.user.create({
      data: { email: login, firstName: name, lastName: "მენეჯერი", passwordHash: await bcrypt.hash(password, 12), emailVerifiedAt: new Date() },
    });
    const industryId = catId(industry, "INDUSTRY");
    const logo = `/images/companies/${login === "stepit" ? "step" : login}.png`;
    const company = await db.company.create({
      data: {
        slug: login,
        legalName: name,
        registrationNumber: `LAUNCH-${i + 1}`,
        country: "GE",
        city: "თბილისი",
        legalAddress: "საქართველო",
        description: text,
        contactPerson: name,
        contactEmail: login,
        logoUrl: logo,
        coverUrl: `/images/tile-${tile}.jpg`,
        verificationStatus: "VERIFIED",
        verifiedAt: new Date(),
        createdById: user.id,
        categories: industryId ? { create: [{ categoryId: industryId }] } : undefined,
        members: { create: { userId: user.id, role: "OWNER", permissions: [...DEFAULT_PERMISSIONS.OWNER] } },
      },
    });
    const offer = await db.offer.create({
      data: {
        type: "OFFER",
        title,
        description: text,
        categoryId: catId(offerCategory, "OFFER"),
        itemKind: "SERVICE",
        perk: "შეთანხმებით",
        allSectors: true,
        city: "თბილისი",
        authorUserId: user.id,
        companyId: company.id,
        status: "PUBLISHED",
        publishedAt: new Date(Date.now() - i * 3600_000),
      },
    });
    made[login] = { userId: user.id, companyId: company.id, offerId: offer.id, title };
    logins.push(`${name}\n  ლოგინი: ${login}\n  პაროლი: ${password}\n`);
  }

  for (const [i, [buyer, seller, stage, amount, messages]] of DEALS.entries()) {
    const at = (j: number) => new Date(Date.now() - (i * 5 + (messages.length - j)) * 3600_000);
    await db.conversation.create({
      data: {
        offerId: made[seller].offerId,
        subject: made[seller].title,
        stage,
        amount,
        createdAt: at(0),
        lastMessageAt: at(messages.length - 1),
        participants: {
          create: [
            { userId: made[seller].userId, companyId: made[seller].companyId, side: "AUTHOR", lastReadAt: new Date() },
            { userId: made[buyer].userId, companyId: made[buyer].companyId, side: "RESPONDER", lastReadAt: new Date() },
          ],
        },
        messages: { create: messages.map(([from, body], j) => ({ senderId: made[from].userId, body, createdAt: at(j) })) },
      },
    });
  }

  mkdirSync("storage/launch", { recursive: true });
  writeFileSync("storage/launch/logins.txt", logins.join("\n"), "utf8");
  console.log(`companies ${COMPANIES.length}, negotiations ${DEALS.length}`);
}

main().finally(() => db.$disconnect());
