import "dotenv/config";
import bcrypt from "bcryptjs";
import { EntryOwner, PrismaClient, UserRole } from "@prisma/client";
const prisma = new PrismaClient();
async function main() {
  if(process.env.DATABASE_URL !== "file:./sandbox-qa.db") throw Error("Solo se admite la base QA");
  await prisma.household.deleteMany({where:{id:"demo"}});
  const household = await prisma.household.create({
    data: { id:"demo", name: "Familia Ana y Leo" }
  });

  const [anaHash, leoHash] = await Promise.all([
    bcrypt.hash("AnaDemo77!", 12),
    bcrypt.hash("LeoDemo77!", 12)
  ]);

  await prisma.user.createMany({
    data: [
      {
        email: "ana@example.test",
        displayName: "Ana",
        passwordHash: anaHash,
        role: UserRole.ADMIN,
        householdId: household.id
      },
      {
        email: "leo@example.test",
        displayName: "Leo",
        passwordHash: leoHash,
        role: UserRole.MEMBER,
        householdId: household.id
      }
    ]
  });


  for(const [i,name] of ["Enero","Febrero","Marzo"].entries()){
    const month = await prisma.financeMonth.create({data:{name,year:2027,monthNumber:i+1,householdId:household.id}});
    const rows: [string,string,number,number][] = [
      ["INGRESOS","Ingreso después de impuestos",1800+i*100,1600],
      ["IMPUESTOS","Total impuestos y cuotas",300,250],
      ["HOGAR","Gastos del hogar",600,600],
      ["PERSONAL","Total gastos personales",900,800],
      ["AHORROS","Ahorros",300+i*100,200]
    ];
    for(const [sortOrder,[section,label,a,b]] of rows.entries()){
      for(const [owner,amount] of [[EntryOwner.ANA,a],[EntryOwner.LEO,b]] as const)
        await prisma.financeEntry.create({data:{monthId:month.id,owner,section,label,amount,sortOrder}});
    }
    await prisma.financeEntry.create({data:{monthId:month.id,owner:"SHARED",section:"HOGAR",label:"Gastos del hogar",amount:1200}});
  }
}
main()
  .catch(error => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
