import jwt from 'jsonwebtoken'
import {userTokenSchema} from '../validation/token.validation.js'

const JWT_SECRET1 = process.env.JWT_SECRET

export async function createUserToken(payload, JWT_SECRET) {
    const validationResult = await userTokenSchema.safeParseAsync(payload)
    
    if(validationResult.error){
        throw new Error(validationResult.error.message)
    }

    const payloadValidatedData = validationResult.data

    const token = jwt.sign(payloadValidatedData, JWT_SECRET1)

    return token
}

export  function validateUserToken(token){
    try{

    const payload = jwt.verify(token, JWT_SECRET1)
    return payload
    } catch(error) {
        return null;
    }

}
