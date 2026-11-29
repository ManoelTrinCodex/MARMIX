

import { NextResponse } from 'next/server'
import { updateUserPassword } from '@/modules/auth/repository/authRepository'
import { resetPasswordSchema } from '@/modules/auth/schemas/zodSchemas'
import { AppError, getZodError } from '@/libs/errors/AppError' // <-- Nossa fábrica de erros

export async function POST(request) {
  let body = null;

  try {
    body = await request.json()
    const validation = resetPasswordSchema.safeParse(body)

    if (!validation.success) {
      // Retorna o formato estruturado logo na validação do Zod
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            message: getZodError(validation), 
            code: 'VALIDATION_ERROR', 
            source: 'api:auth:resetPassword' 
          } 
        },
        { status: 400 }
      )
    }

    await updateUserPassword(validation.data.password)
    
    return NextResponse.json({ success: true }, { status: 200 })

  } catch (error) {
    // ⚠️ PADRÃO DE CAPTURA DE ERRO DA API
    // Se for um AppError (veio do Repositório), mantém os dados. Se for erro de servidor desconhecido, cria um genérico.
    const isAppError = error instanceof AppError || error.name === 'AppError';
    
    const errorResponse = {
      message: isAppError ? error.message : 'Erro interno ao redefinir a senha.',
      code: isAppError ? error.code : 'INTERNAL_SERVER_ERROR',
      source: isAppError ? error.source : 'api:auth:resetPassword', // <-- Flag da rota
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    }

    // Console colorido no terminal do seu servidor (muito útil no VS Code)
    console.error(`🔴 [API ERROR] Origem: ${errorResponse.source} | Code: ${errorResponse.code}`, error);

    return NextResponse.json({ success: false, error: errorResponse }, { status: 400 })
  }
}

