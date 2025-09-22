import express from 'express'
import {shortenPostRequestBodySchema} from '../validation/request.validation.js'
import { treeifyError } from 'zod'
import {insertUrl} from '../services/url.service.js'
import {nanoid} from 'nanoid'
import {ensureAuthenticated} from '../middlewares/auth.middleware.js'
import { urlsTable } from '../models/url.model.js'
import {and, eq} from 'drizzle-orm'
import {db} from '../db/index.js'


const router = express.Router()

router.post('/shorten', ensureAuthenticated, async(req, res) =>{
    const userId = req.user?.id

    const validationResult = await shortenPostRequestBodySchema.safeParseAsync(req.body)

    if(validationResult.error){
        return res.status(400).json({error: treeifyError(validationResult.error)})
    }

    const {url, code} = validationResult.data
    const shortCode = code ?? nanoid(6)

    const result = await insertUrl(url, shortCode, userId)

    return res.status(201).json({id: result.id, shortCode: result.shortCode, targetURL: result.targetURL})
})

router.delete('/:id', ensureAuthenticated, async (req, res)=> {
    const id = req.params.id
    const result = await db.delete(urlsTable)
            .where(
                and(eq(urlsTable.id, id), eq(urlsTable.userId, req.user.id)))
    return res.status(200).json({deleted: true})
})

router.get('/codes', ensureAuthenticated, async (req, res)=> {
    const codes = await db.select().from(urlsTable).where(eq(urlsTable.userId, req.user.id))
    return res.json({codes})
})

router.get('/:shortCode', async (req, res) => {
    const code = req.params.shortCode

    const [result] = await db.select({targetURL: urlsTable.targetURL}).from(urlsTable).where(eq(urlsTable.shortCode, code))
    if(!result) {
        return res.status(404).json({error: 'Invalid URL'})
    }

    return res.redirect(result.targetURL)
})

export default router