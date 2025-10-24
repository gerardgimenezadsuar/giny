import { SettingsSelector } from './SettingsUtilities'


export const ModelsSettings = () => {

    return (
        <div className="grid gap-x-8" style={{ gridTemplateColumns: 'minmax(22rem, 32rem) 1fr' }}>
            <SettingsSelector
                label="Temperatura"
                description="Controla la creativitat de les respostes."
                value="Estàndard"
            />
        </div>
    )
}


