import { SettingsSelector } from './SettingsUtilities'


export const CapacitySettings = () => {

    return (
        <div className="grid gap-x-8" style={{ gridTemplateColumns: 'minmax(22rem, 32rem) 1fr' }}>
            <SettingsSelector
                label="Límit de cerques web"
                description="Restringeix el nombre de cerques pel Web Search per sessió."
                value="Limitat"
            />

            <SettingsSelector
                label="Ús de GPU"
                description="Defineix un límit d'ús de la GPU per a tasques intensives."
                value="Moderat"
            />

            <SettingsSelector
                label="Límit de context"
                description="Defineix un límit de context per a tasques intensives."
                value="Sense límit"
            />
        </div>
    )
}


