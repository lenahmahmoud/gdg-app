import  {resolve} from "node:path"
import{config}from "dotenv"
if(process.env.ENV_MODE !=="production"){
    config({path:resolve("./config/.env")})
}
export const PORT = parseInt(process.env.PORT)
export const DB_URI =process.env.DB_URI
export const TOKEN_SECRET_KEY = process.env.TOKEN_SECRET_KEY
export const SALT= parseInt(process.env.SALT)