import RNPixlogSDK from 'react-native-pixlog'

const greetings = (name: string): string => {
    return RNPixlogSDK.greeting(name)
}

const navigate = (screenName: string, payload: object | null) => {
    try {
        RNPixlogSDK.push(screenName, payload)
    } catch (error) {
        console.error('RNPixlogSDK.push not implemented', error)
    }
}

const pop = () => {
    try {
        RNPixlogSDK.pop()
    } catch (error) {
        console.error('RNPixlogSDK.pop not implemented')
    }
}

export default {
    greetings,
    navigate,
    pop
}