// swagger-ui-react ships no type declarations and has no @types package.
declare module "swagger-ui-react" {
  export default function SwaggerUI(props: { url?: string; spec?: object }): React.JSX.Element;
}
