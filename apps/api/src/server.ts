import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import { PrismaClient, Role } from '@prisma/client';
import { z } from 'zod';

const app = express();
app.set('trust proxy', 1);
const prisma = new PrismaClient();
const PORT = Number(process.env.PORT || 4000);
const JWT_SECRET = process.env.JWT_SECRET || 'local-only-change-me';
app.use(helmet());
app.use(cors({origin:process.env.WEB_ORIGIN || 'http://localhost:3000',credentials:true}));
app.use((req:Request,_res:Response,next:NextFunction)=>{
  if(req.method==='POST'){
    console.log(JSON.stringify({
      level:'request-debug',
      method:req.method,
      path:req.path,
      contentType:req.headers['content-type'],
      contentLength:req.headers['content-length']
    }));
  }
  next();
});
app.use(express.json({limit:'1mb'}));
app.use(rateLimit({windowMs:60_000,limit:120,standardHeaders:true,legacyHeaders:false}));
app.use((req:Request,res:Response,next:NextFunction)=>{(req as any).requestId=randomUUID();res.setHeader('X-Request-ID',(req as any).requestId);next();});
type AuthRequest = Request & { user?: {id:string;email:string;role:Role} };
const asyncRoute = (fn:(req:AuthRequest,res:Response,next:NextFunction)=>Promise<any>) => (req:Request,res:Response,next:NextFunction)=>Promise.resolve(fn(req as AuthRequest,res,next)).catch(next);
const auth = asyncRoute(async(req,res,next)=>{
  const header=req.headers.authorization;
  if(!header?.startsWith('Bearer ')){res.status(401).json({error:{code:'UNAUTHENTICATED',message:'Please sign in.'}});return;}
  try { const payload=jwt.verify(header.slice(7),JWT_SECRET) as any; req.user={id:payload.sub,email:payload.email,role:payload.role}; next(); }
  catch {res.status(401).json({error:{code:'INVALID_SESSION',message:'Your session is invalid or expired.'}});}
});
const allow = (...roles:Role[]) => (req:Request,res:Response,next:NextFunction)=>{if(!(req as AuthRequest).user||!roles.includes((req as AuthRequest).user!.role)){res.status(403).json({error:{code:'FORBIDDEN',message:'You do not have permission for this action.'}});return;}next();};
app.get('/health',(_req,res)=>res.json({status:'ok',service:'peoplecore-api'}));
app.post('/api/v1/auth/login',asyncRoute(async(req,res)=>{
  const schema=z.object({email:z.string().email(),password:z.string().min(8)});
  const parsed=schema.safeParse(req.body); if(!parsed.success){res.status(400).json({error:{code:'VALIDATION_ERROR',message:'Enter a valid email and password.'}});return;}
  const user=await prisma.user.findUnique({where:{email:parsed.data.email.toLowerCase()}});
  if(!user||!(await bcrypt.compare(parsed.data.password,user.passwordHash))){res.status(401).json({error:{code:'INVALID_CREDENTIALS',message:'Email or password is incorrect.'}});return;}
  const token=jwt.sign({email:user.email,role:user.role},JWT_SECRET,{subject:user.id,expiresIn:'8h'});
  res.json({data:{token,user:{id:user.id,email:user.email,role:user.role}}});
}));
app.get('/api/v1/auth/me',auth,asyncRoute(async(req,res)=>res.json({data:req.user})));
app.get('/api/v1/employees',auth,asyncRoute(async(req,res)=>{
  const q=String(req.query.q||'');
  const rows=await prisma.employee.findMany({where:{employmentStatus:'ACTIVE',...(req.user!.role===Role.EMPLOYEE?{userId:req.user!.id}:{}),...(q?{OR:[{firstName:{contains:q,mode:'insensitive'}},{lastName:{contains:q,mode:'insensitive'}},{email:{contains:q,mode:'insensitive'}}]}:{})},include:{department:true},orderBy:{firstName:'asc'},take:100});
  const safe=rows.map(({id,employeeCode,firstName,lastName,email,jobTitle,location,joinDate,department})=>({id,employeeCode,firstName,lastName,email,jobTitle,location,joinDate,department:department.name}));
  res.json({data:safe,meta:{count:safe.length,limit:100}});
}));
app.get('/api/v1/attendance/today',auth,asyncRoute(async(req,res)=>{
  const now=new Date();
  const start=new Date(now);
  start.setHours(0,0,0,0);
  const end=new Date(start);
  end.setDate(end.getDate()+1);

  const employeeFilter = req.user!.role===Role.EMPLOYEE
    ? await prisma.employee.findFirst({where:{userId:req.user!.id},select:{id:true}})
    : null;

  if(req.user!.role===Role.EMPLOYEE&&!employeeFilter){
    res.json({data:[]});
    return;
  }

  const rows=await prisma.attendance.findMany({
    where:{
      workDate:{gte:start,lt:end},
      ...(employeeFilter?{employeeId:employeeFilter.id}:{})
    },
    include:{employee:{select:{firstName:true,lastName:true,employeeCode:true}}},
    orderBy:{checkIn:'desc'}
  });
  res.json({data:rows});
}));
app.post('/api/v1/attendance/check-in',auth,asyncRoute(async(req,res)=>{
  const schema=z.object({employeeId:z.string().min(1),shiftId:z.string().optional()});
  const p=schema.safeParse(req.body);if(!p.success){res.status(400).json({error:{code:'VALIDATION_ERROR',message:'A valid employeeId is required.'}});return;}
  if(req.user!.role===Role.EMPLOYEE){const own=await prisma.employee.findFirst({where:{userId:req.user!.id}});if(!own||own.id!==p.data.employeeId){res.status(403).json({error:{code:'FORBIDDEN',message:'You can only record your own attendance.'}});return;}}
  const now=new Date();const day=new Date(now);day.setHours(0,0,0,0);
  try {const row=await prisma.attendance.create({data:{employeeId:p.data.employeeId,shiftId:p.data.shiftId,workDate:day,checkIn:now,status:'PRESENT'}});res.status(201).json({data:row});}
  catch {res.status(409).json({error:{code:'ALREADY_CHECKED_IN',message:'Attendance already exists for this employee today.'}});}
}));
app.post('/api/v1/attendance/check-out',auth,asyncRoute(async(req,res)=>{
  const schema=z.object({attendanceId:z.string().min(1)});const p=schema.safeParse(req.body);
  if(!p.success){res.status(400).json({error:{code:'VALIDATION_ERROR',message:'A valid attendanceId is required.'}});return;}
  const row=await prisma.attendance.findUnique({where:{id:p.data.attendanceId}});
  if(!row){res.status(404).json({error:{code:'NOT_FOUND',message:'Attendance record not found.'}});return;}
  if(req.user!.role===Role.EMPLOYEE){
    const own=await prisma.employee.findFirst({where:{userId:req.user!.id},select:{id:true}});
    if(!own||own.id!==row.employeeId){
      res.status(403).json({error:{code:'FORBIDDEN',message:'You can only close your own attendance.'}});
      return;
    }
  }
  if(row.checkOut){res.status(409).json({error:{code:'ALREADY_CHECKED_OUT',message:'This attendance record is already closed.'}});return;}
  const updated=await prisma.attendance.update({where:{id:row.id},data:{checkOut:new Date()}});res.json({data:updated});
}));
app.get('/api/v1/leave',auth,asyncRoute(async(req,res)=>{
  const rows=await prisma.leaveRequest.findMany({where:req.user!.role===Role.EMPLOYEE?{employee:{userId:req.user!.id}}:{},include:{employee:{select:{firstName:true,lastName:true,employeeCode:true}}},orderBy:{createdAt:'desc'},take:100});
  res.json({data:rows});
}));
app.post('/api/v1/leave',auth,asyncRoute(async(req,res)=>{
  const schema=z.object({employeeId:z.string().min(1),leaveType:z.enum(['ANNUAL','SICK','PERSONAL']),startDate:z.coerce.date(),endDate:z.coerce.date(),days:z.number().positive().max(60),reason:z.string().min(5).max(500)});
  const p=schema.safeParse(req.body);if(!p.success){res.status(400).json({error:{code:'VALIDATION_ERROR',message:'Check the leave dates, type, days and reason.'}});return;}
  if(p.data.endDate<p.data.startDate){res.status(400).json({error:{code:'INVALID_DATE_RANGE',message:'End date must be on or after start date.'}});return;}
  if(req.user!.role===Role.EMPLOYEE){const own=await prisma.employee.findFirst({where:{userId:req.user!.id}});if(!own||own.id!==p.data.employeeId){res.status(403).json({error:{code:'FORBIDDEN',message:'You can only request leave for yourself.'}});return;}}
  const overlap=await prisma.leaveRequest.findFirst({where:{employeeId:p.data.employeeId,status:{in:['PENDING','APPROVED']},startDate:{lte:p.data.endDate},endDate:{gte:p.data.startDate}}});
  if(overlap){res.status(409).json({error:{code:'LEAVE_OVERLAP',message:'An overlapping leave request already exists.'}});return;}
  const row=await prisma.leaveRequest.create({data:{...p.data}});res.status(201).json({data:row});
}));
app.patch('/api/v1/leave/:id/decision',auth,allow(Role.MANAGER,Role.HR,Role.ADMIN),asyncRoute(async(req,res)=>{
  const p=z.object({decision:z.enum(['APPROVED','REJECTED'])}).safeParse(req.body);if(!p.success){res.status(400).json({error:{code:'VALIDATION_ERROR',message:'Decision must be APPROVED or REJECTED.'}});return;}
  const idParam=z.string().min(1).safeParse(req.params.id);
  if(!idParam.success){res.status(400).json({error:{code:'INVALID_ID',message:'A valid leave request ID is required.'}});return;}
  const row=await prisma.leaveRequest.findUnique({where:{id:idParam.data}});if(!row){res.status(404).json({error:{code:'NOT_FOUND',message:'Leave request not found.'}});return;}
  if(row.status!=='PENDING'){res.status(409).json({error:{code:'INVALID_STATE',message:'Only pending requests can be decided.'}});return;}
  const updated=await prisma.leaveRequest.update({where:{id:row.id},data:{status:p.data.decision,decidedBy:req.user!.id,decidedAt:new Date()}});
  await prisma.auditEvent.create({data:{actorId:req.user!.id,action:`LEAVE_${p.data.decision}`,entityType:'LeaveRequest',entityId:row.id,requestId:(req as any).requestId}});
  res.json({data:updated});
}));
app.post('/api/v1/payroll/runs',auth,allow(Role.PAYROLL,Role.HR,Role.ADMIN),asyncRoute(async(req,res)=>{
  const p=z.object({periodId:z.string().min(1),idempotencyKey:z.string().min(8).max(120)}).safeParse(req.body);
  if(!p.success){res.status(400).json({error:{code:'VALIDATION_ERROR',message:'A periodId and idempotencyKey are required.'}});return;}
  const existing=await prisma.payrollRun.findUnique({where:{idempotencyKey:p.data.idempotencyKey}});
  if(existing){res.json({data:existing,replayed:true});return;}
  const period=await prisma.payrollPeriod.findUnique({where:{id:p.data.periodId}});if(!period){res.status(404).json({error:{code:'PERIOD_NOT_FOUND',message:'Payroll period not found.'}});return;}
  const run=await prisma.payrollRun.create({data:{periodId:period.id,idempotencyKey:p.data.idempotencyKey,status:'DRAFT'}});
  res.status(201).json({data:run,message:'Draft payroll run created. Calculation service integration is required before approval.'});
}));
app.use((err:unknown,req:Request,res:Response,_next:NextFunction)=>{const requestId=(req as any).requestId;console.error(JSON.stringify({level:'error',requestId,error:err instanceof Error?err.message:'unknown',stack:err instanceof Error?err.stack:undefined}));res.status(500).json({error:{code:'INTERNAL_ERROR',message:'Something went wrong. Please retry later.',requestId}});});
const server=app.listen(PORT,()=>console.log(`PeopleCore API listening on ${PORT}`));
process.on('SIGTERM',()=>server.close(()=>prisma.$disconnect()));
export {app};
