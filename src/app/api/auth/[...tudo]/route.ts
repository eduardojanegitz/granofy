import { auth } from "@/servidor/auth";
const tratar = (req: Request) => auth().handler(req);
export { tratar as GET, tratar as POST };
