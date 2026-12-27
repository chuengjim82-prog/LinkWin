using System.Reflection;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Text.Json.Serialization.Metadata;

namespace LinkWin.Dtos.Base.Auth;

public static class AuthWriteDefaults
{
    // 仅调整写入请求，保留查询、可空属性及更新时未传字段的原有语义。
    public static void Configure(JsonSerializerOptions options)
    {
        var resolver = options.TypeInfoResolver ?? new DefaultJsonTypeInfoResolver();
        options.TypeInfoResolver = resolver.WithAddedModifier(Apply);
    }

    private static void Apply(JsonTypeInfo info)
    {
        var type = info.Type;
        if (type.Namespace != typeof(AuthWriteDefaults).Namespace ||
            !(type.Name.EndsWith("CreateDto", StringComparison.Ordinal) ||
              type.Name.EndsWith("UpdateDto", StringComparison.Ordinal))) return;

        var nullability = new NullabilityInfoContext();
        foreach (var property in info.Properties)
        {
            if (property.Set is not { } set || property.CustomConverter != null) continue;
            var t = property.PropertyType;
            if (t == typeof(string) && property.AttributeProvider is PropertyInfo member &&
                nullability.Create(member).WriteState == NullabilityState.NotNull)
                property.Set = (target, value) => set(target, value ?? "");
            else if (t == typeof(int)) property.CustomConverter = new IntegerConverter<int>();
            else if (t == typeof(long)) property.CustomConverter = new IntegerConverter<long>();
            else if (t == typeof(short)) property.CustomConverter = new IntegerConverter<short>();
            else if (t == typeof(byte)) property.CustomConverter = new IntegerConverter<byte>();
        }
    }

    private sealed class IntegerConverter<T> : JsonConverter<T> where T : struct
    {
        public override bool HandleNull => true;

        public override T Read(ref Utf8JsonReader reader, Type type, JsonSerializerOptions options)
        {
            if (reader.TokenType == JsonTokenType.Null ||
                reader.TokenType == JsonTokenType.String && reader.ValueTextEquals(""))
                return default;
            return JsonSerializer.Deserialize<T>(ref reader, options);
        }

        public override void Write(Utf8JsonWriter writer, T value, JsonSerializerOptions options) =>
            JsonSerializer.Serialize(writer, value, options);
    }
}
