using FluentValidation;
using FluentValidation.Results;
using FluentValidation.Internal;
using LinkWin.Api.Shared.Services;
using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.Extensions.DependencyInjection;

namespace LinkWin.Api.Shared.Filters;

/// <summary>
/// 替代已弃用的 FluentValidation.AspNetCore 自动校验：对 Action 复杂类型参数调用已注册的 IValidator&lt;T&gt;。
/// 失败时返回 ValidationProblemDetails，由 <see cref="ApiResultFilter"/> 包装为统一 ApiResult。
/// </summary>
public sealed class FluentValidationActionFilter : IAsyncActionFilter
{
    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        foreach (var argument in context.ActionArguments.Values)
        {
            if (argument is null || !ShouldValidate(argument.GetType()))
                continue;

            var result = await ValidateAsync(context.HttpContext.RequestServices, argument, context.HttpContext.RequestAborted);
            if (result is null || result.IsValid)
                continue;

            // 仅在注册了语言服务的应用中处理，保留字段名、错误顺序和自定义业务提示。
            if (context.HttpContext.RequestServices.GetService<ILanguageResourceService>() != null)
            {
                foreach (var error in result.Errors)
                {
                    var key = ValidationMessage(error);
                    if (key == null) continue;
                    var localized = await BackendMessages.ResolveAsync(context.HttpContext, key);
                    error.ErrorMessage = error.CustomState is BackendMessage || key.Chinese == error.ErrorMessage ||
                        string.IsNullOrEmpty(error.PropertyName)
                        ? localized : $"{error.PropertyName}: {localized}";
                }
            }
            context.Result = new BadRequestObjectResult(ToValidationProblemDetails(result));
            return;
        }

        await next();
    }

    static bool ShouldValidate(Type type) =>
        type != typeof(string)
        && type != typeof(CancellationToken)
        && !type.IsPrimitive
        && !type.IsEnum;

    static async Task<ValidationResult?> ValidateAsync(
        IServiceProvider services,
        object instance,
        CancellationToken cancellation)
    {
        var type = instance.GetType();
        var validatorType = typeof(IValidator<>).MakeGenericType(type);
        if (services.GetService(validatorType) is not IValidator validator)
            return null;

        var contextType = typeof(ValidationContext<>).MakeGenericType(type);
        var validationContext = (IValidationContext)Activator.CreateInstance(contextType, instance)!;
        return await validator.ValidateAsync(validationContext, cancellation);
    }

    private static BackendMessage? ValidationMessage(ValidationFailure error)
    {
        if (error.CustomState is BackendMessage message) return message;
        if (MessageKeys.FromOriginal(error.ErrorMessage) is { } known) return known;
        var args = error.FormattedMessagePlaceholderValues;
        if (args == null || string.IsNullOrEmpty(error.ErrorCode)) return null;
        var key = error.ErrorCode switch
        {
            "NotEmptyValidator" or "NotNullValidator" => MessageKeys.Required,
            "MaximumLengthValidator" when args.GetValueOrDefault("MaxLength") is int max => MessageKeys.MaxLength(max),
            "MinimumLengthValidator" when args.GetValueOrDefault("MinLength") is int min => MessageKeys.MinLength(min),
            "EmailValidator" => MessageKeys.Email,
            "RegularExpressionValidator" => MessageKeys.InvalidFormat,
            "EnumValidator" => MessageKeys.InvalidOption,
            "GreaterThanValidator" or "GreaterThanOrEqualValidator" or "LessThanValidator" or
                "LessThanOrEqualValidator" or "InclusiveBetweenValidator" or "ExclusiveBetweenValidator" => MessageKeys.InvalidValue,
            _ => null
        };
        if (key == null) return null;
        // 同一验证器可能用 WithMessage 提供了具体业务提示，只转换框架默认消息。
        var template = ValidatorOptions.Global.LanguageManager.GetString(error.ErrorCode);
        if (string.IsNullOrEmpty(template)) return null;
        var formatter = new MessageFormatter();
        foreach (var arg in args) formatter.AppendArgument(arg.Key, arg.Value);
        return formatter.BuildMessage(template) == error.ErrorMessage ? key : null;
    }

    static ValidationProblemDetails ToValidationProblemDetails(ValidationResult result)
    {
        var errors = result.Errors
            .GroupBy(e => string.IsNullOrEmpty(e.PropertyName) ? string.Empty : e.PropertyName)
            .ToDictionary(g => g.Key, g => g.Select(e => e.ErrorMessage).ToArray());

        return new ValidationProblemDetails(errors)
        {
            Status = StatusCodes.Status400BadRequest,
            Title = "One or more validation errors occurred."
        };
    }
}
