import express from 'express'

import {signupPostRequestBodySchema, loginPostRequestBodySchema} from '../validation/request.validation.js'
import {hashedPasswordwithSalt} from '../utils/hash.js'

import {getUserByEmail, insertUser} from '../services/user.service.js'
import { treeifyError } from 'zod'
import {createUserToken} from '../utils/token.js'

const router = express.Router()

router.post('/signup', async(req, res) =>{
    const validationResult = await signupPostRequestBodySchema.safeParseAsync(req.body);
    
    if(validationResult.error){
        return res.status(400).json({error: treeifyError(validationResult.error)})
    }
    
    const {firstName, lastName, email, password} = validationResult.data

    const existingUser = await getUserByEmail(email)

    if(existingUser) return res.status(400).json({error: `User with email ${email} already exists`})

    const {salt, password: hashedPassword} = hashedPasswordwithSalt(password)
    
    const user = await insertUser(firstName, lastName, email, salt, hashedPassword)

    return res.status(201).json({data: {userId: user.id}})


})

router.post('/login', async(req, res) =>{
    const validationResult = await loginPostRequestBodySchema.safeParseAsync(req.body);

    if(validationResult.error){
    return res.status(400).json({error: treeifyError(validationResult.error)})
    }

    const {email, password} = validationResult.data

    const user = await getUserByEmail(email)

    if(!user) return res.status(400).json({error: `User with email ${email} does not exists`})

    const {password: hashedPassword} = hashedPasswordwithSalt(password, user.salt)

    if(user.password !== hashedPassword) return res.status(400).json({error: `Invalid Password`})

    const token = await createUserToken({id: user.id})

    return res.json({token})

})

export default router