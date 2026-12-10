import { supabase } from "@/services/supabase";
import React, {
    createContext,
    useContext,
    useEffect,
    useState
} from "react";

interface PerfilPsicologo {
    id: string,
    nome: string,
    email?: string
}

interface AuthContextData {
    perfil: PerfilPsicologo | null,
    loading: boolean,
    loginComSupabase: (email : string, password: string) => Promise<any>,
    cadastrarComSupabase: (nome: string, email: string, password: string) => Promise<any>
    cadastrarPaciente: (nome: string, idade: number) => Promise<any>
    recarregarPerfil: () => Promise<void>
    atualizarPerfilLocal: (nome: string) => void
    logout: () => Promise<void>
}

// balão de contexto?

const AuthContext = createContext<AuthContextData>({} as AuthContextData)

// provedor de dados globais
export const AuthProvider: React.FC< { children: React.ReactNode}> = ({ children }) => {
    const [perfil, setPerfil] = useState<PerfilPsicologo | null>(null)
    const [loading, setLoading] = useState(false)

    const atualizarPerfilLocal = (nome: string) =>
        setPerfil((atual) => (atual ? { ...atual, nome } : atual))
    
    const buscarPerfilDoBanco = async (userId : string, email?: string) => {
        try {
            const {data, error} = await supabase
            .from("psicologo")
            .select("id, nome")
            .eq("id", userId)
            .single()

        if (error) {
            console.error("Erro ao buscar perfil do psicólog:", error.message)
            return
        }
        if (data) setPerfil({ ...data, email })
        } catch (err) {
            console.error(err)
        }
    }

    const recarregarPerfil = async () => {
        const { data: { user } } = await supabase.auth.getUser()
        if (user) await buscarPerfilDoBanco(user.id, user.email ?? undefined)
    }

     const loginComSupabase = async (email: string, password: string) => {
        
        setLoading(true)
        //chamanda no backend
        const {data, error} = await supabase.auth.signInWithPassword(
            {
            email,
            password
            }
        )
        //se login sucesso ou erro carregando é falso
        setLoading(false)

        if (error){
            throw error
        }

        if (data?.user) {
            await buscarPerfilDoBanco(data.user.id, data.user.email ?? undefined)
        }

        setLoading(false)
        return data //retorna os dados para o usuario logado
    }

    const cadastrarComSupabase = async (nome: string, email: string, password: string) => {
        setLoading(true)

        const { data, error } = await supabase.auth.signUp({
            email,
            password,
            //envia nome nos metadados para a trigger do banco ler
            options: {
                data: {
                    nome: nome
                }
            }
        })

        setLoading(false)

        if (error) {
            throw error
        }

        return data
    }

    const cadastrarPaciente = async (codinome: string, idade: number) => {
        const psicologoId = perfil?.id
        if (!psicologoId) throw new Error("Sessão não econtrada")

        const { data, error } = await supabase
            .from("paciente")
            .insert({
                codinome: codinome.trim(),
                idade,
                psicologo_id: psicologoId
            })
            .select("id, codinome, idade")
            .single()
        
        if (error) throw error
        return data
    }

        const logout = async () => {
        const { error } = await supabase.auth.signOut()
        if (error) throw error
        setPerfil(null)
    }
    

     //Busca automática se o usuário já abrir o app logado
    useEffect(() => {
        const checarSessaoAtiva = async () => {
            const { data: {user} } = await supabase.auth.getUser(         )
            if (user && !perfil) {
                await buscarPerfilDoBanco(user.id, user.email ?? undefined)
            }
        }
        checarSessaoAtiva()
    }, [])

    return (
        <AuthContext.Provider value={{ perfil, loading, loginComSupabase, cadastrarComSupabase, cadastrarPaciente, recarregarPerfil, atualizarPerfilLocal, logout }}>
            {children}
        </AuthContext.Provider>
    )
}

export const useAuth = () => useContext(AuthContext)