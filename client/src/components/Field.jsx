export default function Field({ label, hint, wide, ...input }) {
    return (
        <label className={wide ? 'field wide' : 'field'}>
            <span>{label}{hint && <small> {hint}</small>}</span>
            <input {...input} />
        </label>
    );
}
